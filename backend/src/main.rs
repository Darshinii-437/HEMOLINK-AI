use std::net::SocketAddr;
use std::sync::Arc;

use hemolink_backend::auth::verifier::{FirebaseTokenVerifier, TokenVerifier};
use hemolink_backend::config::AppConfig;
use hemolink_backend::db::memory::InMemoryStore;
use hemolink_backend::db::persistence::PersistBackend;
use hemolink_backend::jobs::expiry_monitor::spawn_expiry_monitor;
use hemolink_backend::routes::build_router;
use hemolink_backend::state::AppState;
use tokio::net::TcpListener;
use tracing::{info, warn};
use tracing_subscriber::EnvFilter;

#[tokio::main]
async fn main() {
    let _ = dotenvy::dotenv();

    let env_filter = EnvFilter::try_from_default_env()
        .unwrap_or_else(|_| EnvFilter::new("info,hemolink_backend=debug"));
    tracing_subscriber::fmt().with_env_filter(env_filter).init();

    let config = match AppConfig::from_env() {
        Ok(cfg) => cfg,
        Err(err) => {
            eprintln!("Configuration error: {err}");
            std::process::exit(1);
        }
    };

    if config.firebase_auth_emulator_host.is_some() {
        warn!(
            environment = %config.environment,
            "Firebase Auth Emulator verification is ACTIVE (non-production only)"
        );
    }

    let verifier: Arc<dyn TokenVerifier> = Arc::new(FirebaseTokenVerifier::new(
        config.firebase_project_id.clone(),
        config.firebase_auth_emulator_host.clone(),
    ));

    let persistence = PersistBackend::from_env();
    let store = match persistence {
        Some(backend) => Arc::new(InMemoryStore::with_persistence(backend).await),
        None => Arc::new(InMemoryStore::new()),
    };

    let state = AppState {
        config: Arc::new(config.clone()),
        verifier,
        users: store.clone(),
        audits: store.clone(),
        domain: store,
    };

    // Start automated expiry monitor (every 15 minutes).
    spawn_expiry_monitor(state.clone(), 900);

    let app = match build_router(state) {
        Ok(router) => router,
        Err(err) => {
            eprintln!("Router initialization error: {err}");
            std::process::exit(1);
        }
    };

    let addr: SocketAddr = match format!("{}:{}", config.host, config.port).parse() {
        Ok(addr) => addr,
        Err(err) => {
            eprintln!("Invalid HOST/PORT binding: {err}");
            std::process::exit(1);
        }
    };

    let listener = match TcpListener::bind(addr).await {
        Ok(listener) => listener,
        Err(err) => {
            eprintln!("Failed to bind {addr}: {err}");
            std::process::exit(1);
        }
    };

    info!(
        address = %addr,
        environment = %config.environment,
        project_id = %config.firebase_project_id,
        "HEMO LINK AI backend started (Full Platform + Unified Agentic AI)"
    );

    if let Err(err) = axum::serve(listener, app)
        .with_graceful_shutdown(shutdown_signal())
        .await
    {
        eprintln!("Server error: {err}");
        std::process::exit(1);
    }
}

async fn shutdown_signal() {
    let ctrl_c = async {
        let _ = tokio::signal::ctrl_c().await;
    };

    #[cfg(unix)]
    let terminate = async {
        if let Ok(mut sig) =
            tokio::signal::unix::signal(tokio::signal::unix::SignalKind::terminate())
        {
            sig.recv().await;
        }
    };

    #[cfg(not(unix))]
    let terminate = std::future::pending::<()>();

    tokio::select! {
        _ = ctrl_c => {},
        _ = terminate => {},
    }
    info!("Shutdown signal received, draining connections");
}

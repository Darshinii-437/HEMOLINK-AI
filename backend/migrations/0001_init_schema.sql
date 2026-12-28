-- HEMO LINK AI (BloodLink AI) — Normalized MySQL 8.0 Schema (OCI MySQL Compatible)
-- Phase 4: Source of truth for all application, clinical-support, inventory, consent, and audit records.

CREATE TABLE IF NOT EXISTS user_roles (
    code VARCHAR(32) PRIMARY KEY,
    display_name VARCHAR(64) NOT NULL,
    requires_verification BOOLEAN NOT NULL DEFAULT FALSE,
    description VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO user_roles (code, display_name, requires_verification, description) VALUES
    ('donor', 'Voluntary Donor', FALSE, 'Voluntary blood donor managing availability and consent'),
    ('patient', 'Patient / Family Requester', FALSE, 'Authorized requester creating emergency blood requests'),
    ('hospital', 'Hospital', TRUE, 'Verified hospital coordinating blood requests and stock visibility'),
    ('blood_bank', 'Blood Bank', TRUE, 'Verified blood bank managing individual blood units and FEFO stock'),
    ('admin', 'Platform Administrator', TRUE, 'Platform administrator approving facility verification and audits');

CREATE TABLE IF NOT EXISTS users (
    id CHAR(36) PRIMARY KEY,
    firebase_uid VARCHAR(128) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL,
    email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    display_name VARCHAR(120) NOT NULL,
    photo_url VARCHAR(512) NULL,
    phone VARCHAR(24) NULL,
    preferred_language ENUM('en', 'ta', 'hi') NOT NULL DEFAULT 'en',
    requested_role VARCHAR(32) NULL,
    verified_role VARCHAR(32) NULL,
    account_status ENUM(
        'onboarding_required',
        'pending_verification',
        'active',
        'verification_rejected',
        'suspended',
        'deactivated'
    ) NOT NULL DEFAULT 'onboarding_required',
    verification_status ENUM('not_required', 'pending', 'verified', 'rejected') NOT NULL DEFAULT 'not_required',
    onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    last_login_at DATETIME(3) NOT NULL,
    CONSTRAINT fk_users_requested_role FOREIGN KEY (requested_role) REFERENCES user_roles(code),
    CONSTRAINT fk_users_verified_role FOREIGN KEY (verified_role) REFERENCES user_roles(code),
    INDEX idx_users_status_role (account_status, verified_role),
    INDEX idx_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS donor_profiles (
    user_id CHAR(36) PRIMARY KEY,
    blood_group ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') NOT NULL,
    city VARCHAR(80) NOT NULL,
    area VARCHAR(120) NULL,
    availability_status ENUM('available', 'temporarily_unavailable', 'do_not_disturb') NOT NULL DEFAULT 'temporarily_unavailable',
    unavailable_until DATETIME(3) NULL,
    consent_contact BOOLEAN NOT NULL DEFAULT FALSE,
    consent_emergency_alerts BOOLEAN NOT NULL DEFAULT FALSE,
    consent_location_sharing BOOLEAN NOT NULL DEFAULT FALSE,
    consent_updated_at DATETIME(3) NOT NULL,
    last_donated_date DATE NULL,
    donation_count INT UNSIGNED NOT NULL DEFAULT 0,
    updated_at DATETIME(3) NOT NULL,
    CONSTRAINT fk_donor_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_donor_match (blood_group, city, availability_status, consent_emergency_alerts),
    INDEX idx_donor_freshness (updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS hospital_profiles (
    id CHAR(36) PRIMARY KEY,
    user_id CHAR(36) NOT NULL UNIQUE,
    organization_name VARCHAR(160) NOT NULL,
    license_number VARCHAR(80) NOT NULL,
    city VARCHAR(80) NOT NULL,
    address VARCHAR(255) NULL,
    contact_phone VARCHAR(24) NULL,
    latitude DECIMAL(10, 7) NULL,
    longitude DECIMAL(10, 7) NULL,
    verification_status ENUM('pending', 'verified', 'rejected') NOT NULL DEFAULT 'pending',
    verified_by_user_id CHAR(36) NULL,
    verified_at DATETIME(3) NULL,
    updated_at DATETIME(3) NOT NULL,
    CONSTRAINT fk_hospital_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_hospital_verifier FOREIGN KEY (verified_by_user_id) REFERENCES users(id),
    INDEX idx_hospital_city_verified (city, verification_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS blood_bank_profiles (
    id CHAR(36) PRIMARY KEY,
    user_id CHAR(36) NOT NULL UNIQUE,
    organization_name VARCHAR(160) NOT NULL,
    license_number VARCHAR(80) NOT NULL,
    city VARCHAR(80) NOT NULL,
    address VARCHAR(255) NULL,
    contact_phone VARCHAR(24) NULL,
    latitude DECIMAL(10, 7) NULL,
    longitude DECIMAL(10, 7) NULL,
    verification_status ENUM('pending', 'verified', 'rejected') NOT NULL DEFAULT 'pending',
    verified_by_user_id CHAR(36) NULL,
    verified_at DATETIME(3) NULL,
    last_inventory_sync_at DATETIME(3) NULL,
    updated_at DATETIME(3) NOT NULL,
    CONSTRAINT fk_bb_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_bb_verifier FOREIGN KEY (verified_by_user_id) REFERENCES users(id),
    INDEX idx_bb_city_verified (city, verification_status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS blood_components (
    code VARCHAR(32) PRIMARY KEY,
    display_name VARCHAR(80) NOT NULL,
    standard_shelf_life_days INT UNSIGNED NOT NULL,
    storage_condition VARCHAR(160) NOT NULL,
    expiry_warning_days INT UNSIGNED NOT NULL,
    expiry_critical_hours INT UNSIGNED NOT NULL,
    reference_note VARCHAR(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Reference shelf-life rules (WHO / India NBTC standard guidelines). Final suitability is always verified by licensed blood bank staff.
INSERT IGNORE INTO blood_components (code, display_name, standard_shelf_life_days, storage_condition, expiry_warning_days, expiry_critical_hours, reference_note) VALUES
    ('whole_blood', 'Whole Blood', 35, '2°C to 6°C (CPDA-1 standard)', 7, 48, 'Standard CPDA-1 reference; facility SOP governs actual release'),
    ('prbc', 'Packed Red Blood Cells (PRBC)', 42, '2°C to 6°C (SAGM additive)', 7, 48, 'Standard SAGM additive reference; confirm bag label expiry'),
    ('platelets', 'Platelet Concentrate', 5, '20°C to 24°C with continuous agitation', 2, 24, 'Short shelf life — monitor continuously for FEFO release'),
    ('ffp', 'Fresh Frozen Plasma (FFP)', 365, '≤ −18°C frozen storage', 30, 168, 'Verify freezer temperature log and bag label expiry'),
    ('cryoprecipitate', 'Cryoprecipitate', 365, '≤ −18°C frozen storage', 30, 168, 'Verify freezer temperature log and bag label expiry');

CREATE TABLE IF NOT EXISTS blood_units (
    id CHAR(36) PRIMARY KEY,
    blood_bank_id CHAR(36) NOT NULL,
    unit_code VARCHAR(64) NOT NULL UNIQUE,
    blood_group ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') NOT NULL,
    component_code VARCHAR(32) NOT NULL,
    collection_date DATE NOT NULL,
    expiry_date DATE NOT NULL,
    status ENUM('available', 'reserved', 'issued', 'expired', 'discarded') NOT NULL DEFAULT 'available',
    review_flag ENUM('none', 'expiring_soon', 'critical_expiry', 'pending_review') NOT NULL DEFAULT 'none',
    notes VARCHAR(255) NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    CONSTRAINT fk_unit_bank FOREIGN KEY (blood_bank_id) REFERENCES blood_bank_profiles(id),
    CONSTRAINT fk_unit_component FOREIGN KEY (component_code) REFERENCES blood_components(code),
    CONSTRAINT chk_unit_dates CHECK (expiry_date >= collection_date),
    -- FEFO index: First Expiry, First Out prioritization per bank, group, component, status
    INDEX idx_units_fefo (blood_bank_id, status, blood_group, component_code, expiry_date, collection_date),
    INDEX idx_units_expiry_scan (status, expiry_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS inventory_transactions (
    id CHAR(36) PRIMARY KEY,
    unit_id CHAR(36) NOT NULL,
    blood_bank_id CHAR(36) NOT NULL,
    actor_user_id CHAR(36) NULL,
    action ENUM('stock_added', 'reserved', 'released', 'issued', 'marked_expired', 'flagged_review', 'discarded') NOT NULL,
    previous_status VARCHAR(32) NULL,
    new_status VARCHAR(32) NOT NULL,
    reason VARCHAR(255) NULL,
    occurred_at DATETIME(3) NOT NULL,
    CONSTRAINT fk_inv_tx_unit FOREIGN KEY (unit_id) REFERENCES blood_units(id),
    CONSTRAINT fk_inv_tx_bank FOREIGN KEY (blood_bank_id) REFERENCES blood_bank_profiles(id),
    CONSTRAINT fk_inv_tx_actor FOREIGN KEY (actor_user_id) REFERENCES users(id),
    INDEX idx_inv_tx_unit_time (unit_id, occurred_at),
    INDEX idx_inv_tx_bank_time (blood_bank_id, occurred_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS blood_requests (
    id CHAR(36) PRIMARY KEY,
    requester_user_id CHAR(36) NOT NULL,
    blood_group ENUM('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-') NOT NULL,
    component_code VARCHAR(32) NOT NULL,
    units_needed INT UNSIGNED NOT NULL,
    urgency ENUM('critical', 'urgent', 'planned') NOT NULL,
    hospital_name VARCHAR(160) NOT NULL,
    city VARCHAR(80) NOT NULL,
    location_details VARCHAR(255) NULL,
    notes VARCHAR(500) NULL,
    status ENUM(
        'created',
        'searching',
        'notification_sent',
        'response_received',
        'confirmed',
        'fulfilled',
        'cancelled',
        'expired'
    ) NOT NULL DEFAULT 'created',
    matching_bank_count INT UNSIGNED NOT NULL DEFAULT 0,
    matching_donor_count INT UNSIGNED NOT NULL DEFAULT 0,
    data_freshness_note VARCHAR(160) NULL,
    expires_at DATETIME(3) NOT NULL,
    created_at DATETIME(3) NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    CONSTRAINT fk_req_user FOREIGN KEY (requester_user_id) REFERENCES users(id),
    CONSTRAINT fk_req_component FOREIGN KEY (component_code) REFERENCES blood_components(code),
    INDEX idx_req_city_status (city, status, blood_group),
    INDEX idx_req_requester (requester_user_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS donor_responses (
    id CHAR(36) PRIMARY KEY,
    request_id CHAR(36) NOT NULL,
    donor_user_id CHAR(36) NOT NULL,
    response ENUM('accepted', 'declined') NOT NULL,
    location_sharing_granted BOOLEAN NOT NULL DEFAULT FALSE,
    message VARCHAR(255) NULL,
    responded_at DATETIME(3) NOT NULL,
    UNIQUE KEY uq_request_donor (request_id, donor_user_id),
    CONSTRAINT fk_resp_req FOREIGN KEY (request_id) REFERENCES blood_requests(id) ON DELETE CASCADE,
    CONSTRAINT fk_resp_donor FOREIGN KEY (donor_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
    id CHAR(36) PRIMARY KEY,
    recipient_user_id CHAR(36) NOT NULL,
    category ENUM('emergency_request', 'donor_response', 'expiry_alert', 'verification_update', 'system') NOT NULL,
    severity ENUM('info', 'warning', 'critical') NOT NULL DEFAULT 'info',
    title VARCHAR(160) NOT NULL,
    body VARCHAR(500) NOT NULL,
    language ENUM('en', 'ta', 'hi') NOT NULL DEFAULT 'en',
    related_entity_type VARCHAR(48) NULL,
    related_entity_id CHAR(36) NULL,
    read_at DATETIME(3) NULL,
    created_at DATETIME(3) NOT NULL,
    CONSTRAINT fk_notif_user FOREIGN KEY (recipient_user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_notif_user_unread (recipient_user_id, read_at, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS location_sharing_permissions (
    id CHAR(36) PRIMARY KEY,
    request_id CHAR(36) NOT NULL,
    donor_user_id CHAR(36) NOT NULL,
    recipient_user_id CHAR(36) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    latitude DECIMAL(10, 7) NULL,
    longitude DECIMAL(10, 7) NULL,
    approx_area VARCHAR(120) NULL,
    granted_at DATETIME(3) NOT NULL,
    expires_at DATETIME(3) NOT NULL,
    revoked_at DATETIME(3) NULL,
    CONSTRAINT fk_loc_req FOREIGN KEY (request_id) REFERENCES blood_requests(id) ON DELETE CASCADE,
    CONSTRAINT fk_loc_donor FOREIGN KEY (donor_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_loc_recipient FOREIGN KEY (recipient_user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_loc_active (request_id, active, expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS conversation_sessions (
    id CHAR(36) PRIMARY KEY,
    user_id CHAR(36) NOT NULL,
    language ENUM('en', 'ta', 'hi') NOT NULL DEFAULT 'en',
    current_module VARCHAR(64) NULL,
    active_workflow VARCHAR(64) NULL,
    workflow_step INT UNSIGNED NOT NULL DEFAULT 0,
    pending_action_json JSON NULL,
    recent_turns_json JSON NOT NULL,
    updated_at DATETIME(3) NOT NULL,
    created_at DATETIME(3) NOT NULL,
    CONSTRAINT fk_conv_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_conv_user_updated (user_id, updated_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS agent_tool_execution_logs (
    id CHAR(36) PRIMARY KEY,
    session_id CHAR(36) NOT NULL,
    actor_user_id CHAR(36) NOT NULL,
    capability ENUM('understand', 'guide', 'act') NOT NULL,
    tool_name VARCHAR(80) NOT NULL,
    authorization_status ENUM('allowed', 'denied', 'confirmation_required') NOT NULL,
    execution_outcome VARCHAR(64) NOT NULL,
    summary VARCHAR(255) NOT NULL,
    occurred_at DATETIME(3) NOT NULL,
    CONSTRAINT fk_agent_log_session FOREIGN KEY (session_id) REFERENCES conversation_sessions(id) ON DELETE CASCADE,
    CONSTRAINT fk_agent_log_user FOREIGN KEY (actor_user_id) REFERENCES users(id),
    INDEX idx_agent_log_user_time (actor_user_id, occurred_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_records (
    id CHAR(36) PRIMARY KEY,
    actor_user_id CHAR(36) NULL,
    firebase_uid VARCHAR(128) NOT NULL,
    action VARCHAR(96) NOT NULL,
    outcome VARCHAR(32) NOT NULL,
    detail VARCHAR(500) NOT NULL,
    occurred_at DATETIME(3) NOT NULL,
    CONSTRAINT fk_audit_actor FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_audit_action_time (action, occurred_at),
    INDEX idx_audit_actor_time (actor_user_id, occurred_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

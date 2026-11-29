import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Boxes, Plus, Filter, AlertTriangle, ShieldCheck, RefreshCw, Trash2, CheckCircle2 } from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import Modal from '../../components/common/Modal';
import { formatShortDate } from '../../utils/formatters';

const BLOOD_GROUPS = ['All', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const COMPONENTS = ['All', 'RBC', 'Whole Blood', 'Platelets', 'Plasma', 'Cryoprecipitate'];

export default function BloodBankInventoryPage() {
  const { activeFacilityId, facilities } = useOutletContext();
  const { showToast } = useApp();
  const bloodBankId = activeFacilityId || facilities?.find(f => f.facility_type === 'blood_bank')?.id || 4;

  const [inventoryList, setInventoryList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [groupFilter, setGroupFilter] = useState('All');
  const [compFilter, setCompFilter] = useState('All');
  const [excludeExpired, setExcludeExpired] = useState(false);

  // Add Item Modal
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    facility_id: bloodBankId,
    blood_group: 'O-',
    component: 'RBC',
    available_units: 10,
    reserved_units: 0,
    expiry_date: '',
    batch_number: '',
    verification_status: 'verified'
  });

  const loadInventory = async () => {
    setLoading(true);
    try {
      const params = {
        facility_id: bloodBankId,
        blood_group: groupFilter !== 'All' ? groupFilter : undefined,
        component: compFilter !== 'All' ? compFilter : undefined,
        exclude_expired: excludeExpired
      };
      const data = await api.getInventory(params);
      setInventoryList(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInventory();
  }, [bloodBankId, groupFilter, compFilter, excludeExpired]);

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    try {
      if (!addForm.expiry_date) throw new Error('Expiry date required');
      await api.createInventory({
        ...addForm,
        facility_id: Number(bloodBankId),
        available_units: Number(addForm.available_units),
        reserved_units: Number(addForm.reserved_units)
      });
      setIsAddOpen(false);
      showToast('Donation batch saved to depot inventory.', 'success');
      loadInventory();
    } catch (err) {
      showToast(err.message || 'Error saving blood batch.', 'error');
    }
  };

  const handleQuarantine = async (item) => {
    if (!confirm(`Quarantine batch ${item.batch_number}? It will be removed from matching.`)) return;
    try {
      await api.updateInventory(item.id, {
        verification_status: 'quarantined'
      });
      showToast(`Batch ${item.batch_number} placed in quarantine.`, 'info');
      loadInventory();
    } catch (err) {
      showToast(err.message || 'Failed to update quarantine status', 'error');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-red-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <Boxes className="w-4 h-4" />
            <span>Blood Bank Depot Inventory</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Batch-Level Stock & Quality Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Log newly processed donor units, enforce quarantine, and monitor cold-chain shelf life.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={loadInventory}
            className="p-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 rounded-lg shadow-2xs transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-red-500' : ''}`} />
          </button>
          <button
            onClick={() => setIsAddOpen(true)}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-red-600 hover:bg-red-500 text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Process New Donation Batch</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-wrap items-center gap-4 text-xs">
        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="font-semibold text-slate-700">Filter Stock:</span>
        </div>

        <div>
          <label className="text-slate-500 mr-1.5">Blood Group:</label>
          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            className="border border-slate-300 rounded px-2.5 py-1 text-xs bg-white text-slate-800 focus:outline-none"
          >
            {BLOOD_GROUPS.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-slate-500 mr-1.5">Component:</label>
          <select
            value={compFilter}
            onChange={(e) => setCompFilter(e.target.value)}
            className="border border-slate-300 rounded px-2.5 py-1 text-xs bg-white text-slate-800 focus:outline-none"
          >
            {COMPONENTS.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <label className="flex items-center space-x-1.5 text-slate-700 cursor-pointer ml-auto">
          <input
            type="checkbox"
            checked={excludeExpired}
            onChange={(e) => setExcludeExpired(e.target.checked)}
            className="rounded text-red-600 focus:ring-0"
          />
          <span>Exclude Expired Stock</span>
        </label>
      </div>

      {/* Batches Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="p-3.5">Batch / Lot ID</th>
                <th className="p-3.5">Blood Group</th>
                <th className="p-3.5">Component</th>
                <th className="p-3.5">Available Units</th>
                <th className="p-3.5">Reserved Units</th>
                <th className="p-3.5">Expiry Date</th>
                <th className="p-3.5">Quality / Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inventoryList.length === 0 ? (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-slate-400">
                    No batch inventory records found.
                  </td>
                </tr>
              ) : (
                inventoryList.map((item) => {
                  const isExp = item.is_expired;
                  const isNearExp = item.days_until_expiry <= 7 && !isExp;

                  return (
                    <tr
                      key={item.id}
                      className={`hover:bg-slate-50/70 transition-colors ${
                        isExp ? 'bg-red-50/30' : isNearExp ? 'bg-amber-50/20' : ''
                      }`}
                    >
                      <td className="p-3.5 font-mono font-bold text-slate-900">
                        {item.batch_number || `BATCH-${item.id}`}
                      </td>
                      <td className="p-3.5">
                        <span className="font-mono font-bold text-sm text-slate-900 px-2 py-0.5 bg-slate-100 rounded border border-slate-200">
                          {item.blood_group}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-700 font-medium">{item.component}</td>
                      <td className="p-3.5">
                        <span className={`font-bold ${isExp ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                          {item.available_units} Units
                        </span>
                      </td>
                      <td className="p-3.5 text-purple-700 font-semibold">{item.reserved_units}</td>
                      <td className="p-3.5">
                        <span className={`font-medium ${isExp ? 'text-red-700' : isNearExp ? 'text-amber-700 font-bold' : 'text-slate-700'}`}>
                          {formatShortDate(item.expiry_date)}
                        </span>
                        <span className="block text-[10px] text-slate-400">
                          {isExp ? '(Expired)' : `${item.days_until_expiry} days left`}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${
                          item.verification_status === 'verified'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {item.verification_status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right space-x-1.5">
                        {item.verification_status === 'verified' && (
                          <button
                            onClick={() => handleQuarantine(item)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded transition-colors"
                          >
                            Quarantine
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Batch Modal */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Process New Donation Units Batch"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Blood Group *</label>
              <select
                value={addForm.blood_group}
                onChange={(e) => setAddForm({ ...addForm, blood_group: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2 text-slate-800"
              >
                {BLOOD_GROUPS.filter(g => g !== 'All').map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Component *</label>
              <select
                value={addForm.component}
                onChange={(e) => setAddForm({ ...addForm, component: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2 text-slate-800"
              >
                {COMPONENTS.filter(c => c !== 'All').map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Units Collected *</label>
              <input
                type="number"
                min="1"
                value={addForm.available_units}
                onChange={(e) => setAddForm({ ...addForm, available_units: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2 text-slate-800"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Expiration Date *</label>
              <input
                type="date"
                value={addForm.expiry_date}
                onChange={(e) => setAddForm({ ...addForm, expiry_date: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2 text-slate-800"
                required
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Donation Lot / Barcode ID *</label>
            <input
              type="text"
              placeholder="e.g. CRB-2024-DON-401"
              value={addForm.batch_number}
              onChange={(e) => setAddForm({ ...addForm, batch_number: e.target.value })}
              className="w-full border border-slate-300 rounded-lg p-2 text-slate-800"
              required
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setIsAddOpen(false)}
              className="px-4 py-2 border border-slate-300 text-slate-600 rounded-lg hover:bg-slate-50 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded-lg shadow-sm"
            >
              Commit to Active Inventory
            </button>
          </div>
        </form>
      </Modal>

    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  Layers,
  Plus,
  Filter,
  AlertTriangle,
  Clock,
  ShieldCheck,
  ShieldAlert,
  Lock,
  Unlock,
  RefreshCw
} from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import Modal from '../../components/common/Modal';
import { formatShortDate } from '../../utils/formatters';

const BLOOD_GROUPS = ['All', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const COMPONENTS = ['All', 'RBC', 'Whole Blood', 'Platelets', 'Plasma', 'Cryoprecipitate'];

export default function HospitalInventoryPage() {
  const { activeFacilityId, facilities } = useOutletContext();
  const { showToast } = useApp();

  const [inventoryList, setInventoryList] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [groupFilter, setGroupFilter] = useState('All');
  const [compFilter, setCompFilter] = useState('All');
  const [excludeExpired, setExcludeExpired] = useState(false);

  // Add Item Modal
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    facility_id: activeFacilityId || (facilities?.[0]?.id || 1),
    blood_group: 'O+',
    component: 'RBC',
    available_units: 5,
    reserved_units: 0,
    expiry_date: '',
    batch_number: '',
    verification_status: 'verified'
  });

  // Reserve/Release Modal
  const [selectedItem, setSelectedItem] = useState(null);
  const [actionType, setActionType] = useState('reserve'); // 'reserve' or 'release'
  const [actionUnits, setActionUnits] = useState(1);
  const [actionReason, setActionReason] = useState('');
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);

  const loadInventory = async () => {
    setLoading(true);
    try {
      const params = {
        facility_id: activeFacilityId || undefined,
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
  }, [activeFacilityId, groupFilter, compFilter, excludeExpired]);

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    try {
      if (!addForm.expiry_date) throw new Error('Expiry date is required.');
      await api.createInventory({
        ...addForm,
        facility_id: Number(addForm.facility_id),
        available_units: Number(addForm.available_units),
        reserved_units: Number(addForm.reserved_units)
      });
      setIsAddOpen(false);
      showToast('Blood inventory batch registered successfully.', 'success');
      loadInventory();
    } catch (err) {
      showToast(err.message || 'Error creating inventory record.', 'error');
    }
  };

  const handleActionSubmit = async (e) => {
    e.preventDefault();
    if (!selectedItem) return;
    try {
      if (actionType === 'reserve') {
        await api.reserveStock(selectedItem.id, {
          units: Number(actionUnits),
          reason: actionReason || 'Emergency clinical hold'
        });
      } else {
        await api.releaseStock(selectedItem.id, {
          units: Number(actionUnits),
          reason: actionReason || 'Routine stock release'
        });
      }
      setIsActionModalOpen(false);
      showToast(
        actionType === 'reserve' ? 'Units reserved successfully.' : 'Reserved units released.',
        'success'
      );
      loadInventory();
    } catch (err) {
      showToast(err.message || 'Error updating stock reservation.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Page Title & Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-blue-600 font-semibold text-xs uppercase tracking-wider mb-1">
            <Layers className="w-4 h-4" />
            <span>Inventory Management</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Hospital Blood Stock Inventory
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Audit batches, track expiry shelf-life, and safely manage reserved allocations.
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
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Inventory Unit</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-wrap items-center gap-4 text-xs">
        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="font-semibold text-slate-700">Filters:</span>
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
          <span>Exclude Expired Batches</span>
        </label>
      </div>

      {/* Inventory Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="p-3.5">Facility</th>
                <th className="p-3.5">Blood Group</th>
                <th className="p-3.5">Component</th>
                <th className="p-3.5">Available</th>
                <th className="p-3.5">Reserved</th>
                <th className="p-3.5">Expiry Date</th>
                <th className="p-3.5">Batch / Status</th>
                <th className="p-3.5 text-right">Stock Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {inventoryList.length === 0 ? (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-slate-400">
                    No inventory records matching active criteria.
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
                      <td className="p-3.5 font-medium text-slate-800">
                        {item.facility_name}
                      </td>
                      <td className="p-3.5">
                        <span className="font-mono font-bold text-sm text-slate-900 px-2 py-0.5 bg-slate-100 rounded border border-slate-200">
                          {item.blood_group}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-600 font-medium">
                        {item.component}
                      </td>
                      <td className="p-3.5">
                        <span className={`font-bold ${isExp ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                          {item.available_units} Units
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-600">
                        {item.reserved_units > 0 ? (
                          <span className="text-purple-700 font-semibold">{item.reserved_units} Units</span>
                        ) : (
                          '0'
                        )}
                      </td>
                      <td className="p-3.5">
                        <div>
                          <span className={`font-medium ${isExp ? 'text-red-700' : isNearExp ? 'text-amber-700 font-bold' : 'text-slate-700'}`}>
                            {formatShortDate(item.expiry_date)}
                          </span>
                          <span className="block text-[10px] text-slate-400">
                            {isExp ? '(Expired)' : `${item.days_until_expiry} days left`}
                          </span>
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="space-y-0.5">
                          <span className="font-mono text-[11px] text-slate-500 block">
                            {item.batch_number || 'BATCH-STD'}
                          </span>
                          <span className={`inline-block text-[10px] uppercase font-semibold px-1.5 py-0.2 rounded ${
                            item.verification_status === 'verified'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}>
                            {item.verification_status}
                          </span>
                        </div>
                      </td>
                      <td className="p-3.5 text-right space-x-1.5">
                        <button
                          disabled={isExp || item.available_units <= 0}
                          onClick={() => {
                            setSelectedItem(item);
                            setActionType('reserve');
                            setActionUnits(1);
                            setIsActionModalOpen(true);
                          }}
                          className="px-2.5 py-1 text-[11px] font-semibold text-purple-700 bg-purple-50 hover:bg-purple-100 disabled:opacity-30 border border-purple-200 rounded transition-colors inline-flex items-center space-x-1"
                        >
                          <Lock className="w-3 h-3" />
                          <span>Reserve</span>
                        </button>
                        <button
                          disabled={item.reserved_units <= 0}
                          onClick={() => {
                            setSelectedItem(item);
                            setActionType('release');
                            setActionUnits(1);
                            setIsActionModalOpen(true);
                          }}
                          className="px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-30 border border-emerald-200 rounded transition-colors inline-flex items-center space-x-1"
                        >
                          <Unlock className="w-3 h-3" />
                          <span>Release</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Inventory Modal */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="Register Blood Inventory Units"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Facility *</label>
            <select
              value={addForm.facility_id}
              onChange={(e) => setAddForm({ ...addForm, facility_id: e.target.value })}
              className="w-full border border-slate-300 rounded-lg p-2 text-slate-800"
            >
              {facilities?.map((f) => (
                <option key={f.id} value={f.id}>{f.name} ({f.city})</option>
              ))}
            </select>
          </div>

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
              <label className="block font-semibold text-slate-700 mb-1">Available Units *</label>
              <input
                type="number"
                min="0"
                value={addForm.available_units}
                onChange={(e) => setAddForm({ ...addForm, available_units: e.target.value })}
                className="w-full border border-slate-300 rounded-lg p-2 text-slate-800"
                required
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Expiry Date *</label>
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
            <label className="block font-semibold text-slate-700 mb-1">Batch / Barcode Identifier</label>
            <input
              type="text"
              placeholder="e.g. MGH-2024-B101"
              value={addForm.batch_number}
              onChange={(e) => setAddForm({ ...addForm, batch_number: e.target.value })}
              className="w-full border border-slate-300 rounded-lg p-2 text-slate-800"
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
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg shadow-sm"
            >
              Save Record
            </button>
          </div>
        </form>
      </Modal>

      {/* Reserve / Release Modal */}
      <Modal
        isOpen={isActionModalOpen}
        onClose={() => setIsActionModalOpen(false)}
        title={actionType === 'reserve' ? 'Reserve Blood Units' : 'Release Reserved Units'}
      >
        <form onSubmit={handleActionSubmit} className="space-y-4 text-xs">
          <p className="text-slate-600">
            Target Batch: <strong>{selectedItem?.batch_number || 'BATCH-STD'}</strong> ({selectedItem?.blood_group} {selectedItem?.component})
          </p>
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex justify-between">
            <span>Available: <strong>{selectedItem?.available_units}</strong></span>
            <span>Reserved: <strong>{selectedItem?.reserved_units}</strong></span>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Units to {actionType} *</label>
            <input
              type="number"
              min="1"
              max={actionType === 'reserve' ? selectedItem?.available_units : selectedItem?.reserved_units}
              value={actionUnits}
              onChange={(e) => setActionUnits(e.target.value)}
              className="w-full border border-slate-300 rounded-lg p-2 text-slate-800"
              required
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Reason / Case Reference</label>
            <input
              type="text"
              placeholder="e.g. Reserved for OR-4 Cardiac Bypass"
              value={actionReason}
              onChange={(e) => setActionReason(e.target.value)}
              className="w-full border border-slate-300 rounded-lg p-2 text-slate-800"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setIsActionModalOpen(false)}
              className="px-4 py-2 border border-slate-300 text-slate-600 rounded-lg hover:bg-slate-50 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-4 py-2 text-white font-bold rounded-lg shadow-sm ${
                actionType === 'reserve' ? 'bg-purple-600 hover:bg-purple-500' : 'bg-emerald-600 hover:bg-emerald-500'
              }`}
            >
              Confirm {actionType === 'reserve' ? 'Reservation' : 'Release'}
            </button>
          </div>
        </form>
      </Modal>

    </div>
  );
}

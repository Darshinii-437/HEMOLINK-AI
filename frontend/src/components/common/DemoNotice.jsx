import React from 'react';
import { AlertTriangle, ShieldAlert } from 'lucide-react';

export default function DemoNotice({ customText }) {
  return (
    <div className="bg-amber-50 border-l-4 border-amber-500 p-3 rounded-r-md mb-5 shadow-sm">
      <div className="flex items-start">
        <div className="flex-shrink-0 mt-0.5">
          <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />
        </div>
        <div className="ml-3 text-xs text-amber-800 leading-relaxed">
          <span className="font-semibold uppercase tracking-wider text-amber-900 mr-2">
            Prototype Demo Environment:
          </span>
          {customText ||
            "LIFE-LINK is an academic coordination & decision-support prototype. Data displayed is synthetic demonstration inventory. All blood issuances, transfusions, and crossmatches require qualified clinical and laboratory verification."}
        </div>
      </div>
    </div>
  );
}

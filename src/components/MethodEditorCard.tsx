import React, { useState } from 'react';
import {
  Wallet,
  Smartphone,
  Check,
  X,
  Trash2,
  AlertCircle,
  Copy,
  ChevronDown,
  Layers,
  Sparkles,
} from 'lucide-react';

export const SUPPORTED_CRYPTO_NETWORKS = [
  'TRON TRC20',
  'Ethereum ERC20',
  'Binance BEP20',
  'Polygon',
  'Solana',
  'TON',
  'Arbitrum',
] as const;

export type CryptoNetwork = (typeof SUPPORTED_CRYPTO_NETWORKS)[number];

export interface PaymentMethodItem {
  id: string;
  name: string;
  type: 'MFS' | 'CRYPTO';
  accountNumber?: string;
  accountType?: 'Personal' | 'Merchant' | 'Agent';
  cryptoNetwork?: CryptoNetwork | string;
  walletAddress?: string;
  instruction?: string;
  active: boolean;
}

interface MethodEditorCardProps {
  method: PaymentMethodItem;
  isNew?: boolean;
  onSave: (method: PaymentMethodItem) => void;
  onCancel?: () => void;
  onDelete?: (id: string) => void;
  isDark?: boolean;
}

export const MethodEditorCard: React.FC<MethodEditorCardProps> = ({
  method,
  isNew = false,
  onSave,
  onCancel,
  onDelete,
  isDark = true,
}) => {
  const [formData, setFormData] = useState<PaymentMethodItem>({
    ...method,
    type: method.type || 'MFS',
    cryptoNetwork: method.cryptoNetwork || 'TRON TRC20',
    accountType: method.accountType || 'Personal',
  });
  const [isEditing, setIsEditing] = useState<boolean>(isNew);
  const [copied, setCopied] = useState<boolean>(false);

  React.useEffect(() => {
    if (!isEditing) {
      setFormData({
        ...method,
        type: method.type || 'MFS',
        cryptoNetwork: method.cryptoNetwork || 'TRON TRC20',
        accountType: method.accountType || 'Personal',
      });
    }
  }, [method, isEditing]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
    setIsEditing(false);
  };

  return (
    <div
      className={`rounded-2xl border p-5 transition-colors duration-150 shadow-md ${
        formData.active
          ? isDark
            ? 'bg-[#0E1524] border-slate-700/80'
            : 'bg-white border-slate-200'
          : isDark
          ? 'bg-slate-900/40 border-dashed border-slate-800 opacity-70'
          : 'bg-slate-100 border-dashed border-slate-300 opacity-70'
      }`}
    >
      {/* Top Header / View Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/60 pb-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold shadow-xs ${
              formData.type === 'CRYPTO'
                ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                : 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
            }`}
          >
            {formData.type === 'CRYPTO' ? (
              <Wallet className="w-5 h-5" />
            ) : (
              <Smartphone className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4
                className={`text-sm font-bold font-display ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                {formData.name || (formData.type === 'CRYPTO' ? 'Crypto Method' : 'MFS Method')}
              </h4>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase font-bold border ${
                  formData.type === 'CRYPTO'
                    ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30'
                    : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                }`}
              >
                {formData.type}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                  formData.active
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'bg-slate-700/50 text-slate-400'
                }`}
              >
                {formData.active ? 'Active' : 'Disabled'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {formData.type === 'CRYPTO'
                ? `Network: ${formData.cryptoNetwork || 'Unspecified'}`
                : `Account Type: ${formData.accountType || 'Personal'}`}
            </p>
          </div>
        </div>

        {/* Quick Action Buttons */}
        <div className="flex items-center gap-2 self-end sm:self-auto">
          {!isEditing ? (
            <>
              <button
                type="button"
                onClick={() => setIsEditing(true)}
                className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800/80 text-slate-200 text-xs font-semibold hover:border-emerald-500 transition-colors"
              >
                Edit
              </button>
              {onDelete && (
                <button
                  type="button"
                  onClick={() => onDelete(formData.id)}
                  className="p-1.5 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
                  title="Delete method"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (isNew && onCancel) {
                  onCancel();
                } else {
                  setIsEditing(false);
                }
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-700 text-slate-400 text-xs font-semibold hover:text-white"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Editor Form */}
      {isEditing ? (
        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Method Name */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Display Name (নাম)
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="e.g. bKash (বিকাশ) or TON (The Open Network)"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            {/* Method Type Selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Method Category (ক্যাটাগরি)
              </label>
              <select
                value={formData.type}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    type: e.target.value as 'MFS' | 'CRYPTO',
                  }))
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:border-emerald-500 focus:outline-none"
              >
                <option value="MFS">MFS (Mobile Financial Services - bKash / Nagad / Rocket)</option>
                <option value="CRYPTO">CRYPTO (Web3 / Multi-Network Blockchain)</option>
              </select>
            </div>
          </div>

          {/* DYNAMIC FIELD: If CRYPTO -> PRE-DEFINED DROPDOWN FOR CRYPTO NETWORKS */}
          {formData.type === 'CRYPTO' ? (
            <div className="p-3.5 rounded-xl border border-cyan-500/30 bg-cyan-950/20 space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 font-bold">
                <Layers className="w-4 h-4" />
                <span>Crypto Network Configuration (প্রি-ডিফাইন্ড নেটওয়ার্ক সিলেক্টর)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Pre-defined Dropdown for Crypto Networks replacing manual text input */}
                <div>
                  <label className="block text-xs font-semibold text-cyan-200 mb-1">
                    Select Crypto Network (নেটওয়ার্ক ড্রপডাউন) *
                  </label>
                  <div className="relative">
                    <select
                      value={formData.cryptoNetwork || 'TRON TRC20'}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          cryptoNetwork: e.target.value as CryptoNetwork,
                        }))
                      }
                      className="w-full appearance-none px-3 py-2 rounded-xl bg-slate-900 border border-cyan-500/40 text-xs text-cyan-300 font-mono font-bold focus:border-cyan-400 focus:outline-none cursor-pointer pr-8"
                    >
                      {SUPPORTED_CRYPTO_NETWORKS.map((network) => (
                        <option key={network} value={network}>
                          {network}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-cyan-400 absolute right-2.5 top-2.5 pointer-events-none" />
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">
                    ভুল কনফিগারেশন এড়াতে প্রি-ডিফাইন্ড নেটওয়ার্ক নির্বাচন করুন (TRC20, ERC20, BEP20, Polygon, Solana, TON, Arbitrum)।
                  </p>
                </div>

                {/* Wallet Address */}
                <div>
                  <label className="block text-xs font-semibold text-cyan-200 mb-1">
                    Deposit Wallet Address (ওয়ালেট এড্রেস) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.walletAddress || ''}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        walletAddress: e.target.value.trim(),
                      }))
                    }
                    placeholder="e.g. 0xf94710c72b9cdf037c5f86c6727fb9b056b6084a"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-cyan-500/40 text-xs font-mono text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          ) : (
            /* DYNAMIC FIELD: If MFS -> Mobile Account Fields */
            <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-950/20 space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 font-bold">
                <Smartphone className="w-4 h-4" />
                <span>MFS Account Details (মোবাইল ব্যাংকিং অ্যাকাউন্ট)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-emerald-200 mb-1">
                    Phone / Account Number (একাউন্ট নাম্বার) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.accountNumber || ''}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        accountNumber: e.target.value.trim(),
                      }))
                    }
                    placeholder="e.g. 01746006650"
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-emerald-500/40 text-xs font-mono text-white focus:border-emerald-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-emerald-200 mb-1">
                    Account Type (ধরণ)
                  </label>
                  <select
                    value={formData.accountType || 'Personal'}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        accountType: e.target.value as 'Personal' | 'Merchant' | 'Agent',
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-emerald-500/40 text-xs text-white focus:border-emerald-400 focus:outline-none"
                  >
                    <option value="Personal">Personal (সেন্ড মানি)</option>
                    <option value="Merchant">Merchant (পেমেন্ট)</option>
                    <option value="Agent">Agent (ক্যাশ ইন)</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Instructions and Active Toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Instruction for Users (নির্দেশনা)
              </label>
              <input
                type="text"
                value={formData.instruction || ''}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, instruction: e.target.value }))
                }
                placeholder="e.g. Send Money to this personal account and copy TrxID"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-4">
              <input
                type="checkbox"
                id={`active-toggle-${formData.id}`}
                checked={formData.active}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, active: e.target.checked }))
                }
                className="w-4 h-4 rounded text-emerald-500 bg-slate-900 border-slate-700 focus:ring-emerald-500"
              />
              <label
                htmlFor={`active-toggle-${formData.id}`}
                className="text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Enable this method in VIP Modal
              </label>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => {
                if (isNew && onCancel) {
                  onCancel();
                } else {
                  setIsEditing(false);
                }
              }}
              className="px-3.5 py-1.5 rounded-xl border border-slate-700 text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-xl brand-gradient-bg text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 shadow-md shadow-emerald-500/20 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save Method</span>
            </button>
          </div>
        </form>
      ) : (
        /* Summary view when not editing */
        <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-2 font-mono text-slate-300">
              <span className="text-slate-400">
                {formData.type === 'CRYPTO' ? 'Address:' : 'Number:'}
              </span>
              <span className="font-bold text-white">
                {formData.type === 'CRYPTO'
                  ? formData.walletAddress
                    ? `${formData.walletAddress.slice(0, 10)}...${formData.walletAddress.slice(-8)}`
                    : 'No address'
                  : formData.accountNumber || 'No number'}
              </span>
              {(formData.walletAddress || formData.accountNumber) && (
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(formData.walletAddress || formData.accountNumber || '')
                  }
                  className="p-1 rounded text-slate-400 hover:text-emerald-400 transition-colors"
                  title="Copy"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
            </div>
            {formData.instruction && (
              <p className="text-[11px] text-slate-400 italic">
                "{formData.instruction}"
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`text-[11px] font-mono px-2 py-0.5 rounded ${
                formData.active
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {formData.type === 'CRYPTO'
                ? `Network: ${formData.cryptoNetwork}`
                : `Type: ${formData.accountType}`}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

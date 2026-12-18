import { useEffect, useState, type FormEvent } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import {
  X,
  UserRoundPlus,
  Music2,
  Ticket,
  CalendarDays,
  Clock3,
  UserRound,
  Mail,
  RefreshCw,
  CheckCircle2,
  Users,
  MapPin,
} from "lucide-react";
import { auth, db } from "../../firebase/config";
import { AGE_GROUPS } from "../../types/concert";
import type { AgeGroupKey, Concert } from "../../types/concert";

export type AttendeeOrigin = "Local" | "Traveling";

export interface Attendee {
  id: string;
  registrationId: string;
  name: string;
  email: string;
  concertId?: string;
  concertName: string;
  concertType: string;
  concertDate: string;
  concertTime: string;
  ageGroup: AgeGroupKey;
  fanOrigin: AttendeeOrigin;
  checkedIn: boolean;
  createdAt: number;
}

export type AttendeeInput = Omit<Attendee, "id" | "createdAt">;

interface AttendeeFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (attendee: AttendeeInput) => Promise<void>;
  editingAttendee?: Attendee | null;
  concerts?: Concert[];
}

const generateRegistrationId = () =>
  `REG-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

const createEmptyForm = (): AttendeeInput => ({
  registrationId: generateRegistrationId(),
  name: "",
  email: "",
  concertId: "",
  concertName: "",
  concertType: "",
  concertDate: "",
  concertTime: "",
  ageGroup: "25to34",
  fanOrigin: "Local",
  checkedIn: false,
});

export default function AttendeeForm({
  isOpen,
  onClose,
  onSave,
  editingAttendee,
  concerts: concertsProp,
}: AttendeeFormProps) {
  const [form, setForm] = useState<AttendeeInput>(createEmptyForm);
  const [fetchedConcerts, setFetchedConcerts] = useState<Concert[]>([]);
  const [loadingConcerts, setLoadingConcerts] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const availableConcerts = (concertsProp ?? fetchedConcerts).filter(
    (concert) => concert.source === "user",
  );

  useEffect(() => {
    if (!isOpen) return;

    setSaveError("");

    if (editingAttendee) {
      setForm({
        registrationId: editingAttendee.registrationId,
        name: editingAttendee.name,
        email: editingAttendee.email,
        concertId: editingAttendee.concertId ?? "",
        concertName: editingAttendee.concertName,
        concertType: editingAttendee.concertType,
        concertDate: editingAttendee.concertDate,
        concertTime: editingAttendee.concertTime,
        ageGroup: editingAttendee.ageGroup ?? "25to34",
        fanOrigin: editingAttendee.fanOrigin ?? "Local",
        checkedIn: editingAttendee.checkedIn,
      });
    } else {
      setForm(createEmptyForm());
    }

    if (concertsProp) return;

    setLoadingConcerts(true);
    let unsubscribeSnapshot: (() => void) | undefined;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubscribeSnapshot) {
        unsubscribeSnapshot();
        unsubscribeSnapshot = undefined;
      }

      if (!user) {
        setFetchedConcerts([]);
        setSaveError("You must be signed in to load concerts.");
        setLoadingConcerts(false);
        return;
      }

      const concertsRef = collection(db, "users", user.uid, "concerts");
      const q = query(concertsRef, orderBy("date", "desc"));

      unsubscribeSnapshot = onSnapshot(
        q,
        (snapshot) => {
          const list: Concert[] = snapshot.docs.map((doc) => ({
            ...(doc.data() as Omit<Concert, "id">),
            id: doc.id,
          }));
          setFetchedConcerts(list);
          setLoadingConcerts(false);
        },
        (err) => {
          console.error("Error loading concerts:", err);
          setSaveError("Unable to load concerts.");
          setLoadingConcerts(false);
        },
      );
    });

    return () => {
      if (unsubscribeSnapshot) unsubscribeSnapshot();
      unsubscribeAuth();
    };
  }, [isOpen, editingAttendee]);

  if (!isOpen) return null;

  const updateField = <K extends keyof AttendeeInput>(
    field: K,
    value: AttendeeInput[K],
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSelectConcert = (concertId: string) => {
    const selected = availableConcerts.find((c) => String(c.id) === concertId);

    if (!selected) {
      setForm((prev) => ({
        ...prev,
        concertId: "",
        concertName: "",
        concertType: "",
        concertDate: "",
        concertTime: "",
      }));
      return;
    }

    setForm((prev) => ({
      ...prev,
      concertId: selected.id !== undefined ? String(selected.id) : "",
      concertName: selected.name,
      concertType: selected.genre ?? "",
      concertDate: selected.date ?? "",
      concertTime: selected.time ?? "",
    }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (saving) return;

    setSaving(true);
    setSaveError("");

    try {
      await onSave({
        ...form,
        name: form.name.trim(),
        email: form.email.trim(),
        concertName: form.concertName.trim(),
        concertType: form.concertType.trim(),
      });

      onClose();
    } catch (error) {
      console.error("Error saving attendee:", error);
      setSaveError("Unable to save attendee. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-[#D9D0EC] bg-white px-4 py-3 " +
    "text-sm text-[#2C2045] outline-none transition " +
    "placeholder:text-[#88809B] focus:border-[#7913F7] " +
    "focus:ring-2 focus:ring-purple-100";

  const readOnlyClass =
    "w-full rounded-xl border border-[#E6DFF4] bg-[#F7F3FD] px-4 py-3 " +
    "text-sm text-[#4A3B69] outline-none";

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#150D25]/45">
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={editingAttendee ? "Edit Attendee" : "Add Attendee"}
        className="flex h-full w-full max-w-[490px] flex-col overflow-y-auto
                   rounded-l-[28px] bg-[#FCFAFF] px-7 py-8 shadow-2xl
                   sm:px-9"
      >
        <div className="mb-9 flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-[#EEE2FF] p-3 text-[#7913F7]">
              <UserRoundPlus size={28} />
            </div>

            <div>
              <h2 className="text-2xl font-bold text-[#26153B]">
                {editingAttendee ? "Edit Attendee" : "Add Attendee"}
              </h2>
              <p className="mt-1 text-sm text-[#686078]">
                Register a new attendee for a concert.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="text-[#26153B] hover:text-[#7913F7] cursor-pointer"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-5">
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-[#21192F]">
              Concert Name <span className="text-red-500">*</span>
            </span>

            <div className="relative">
              <Music2
                size={18}
                className="absolute left-4 top-3.5 text-[#35254E]"
              />
              <select
                required
                disabled={loadingConcerts}
                value={form.concertId ?? ""}
                onChange={(e) => handleSelectConcert(e.target.value)}
                className={`${inputClass} pl-11`}
              >
                <option value="">
                  {loadingConcerts ? "Loading concerts..." : "Select a concert"}
                </option>
                {availableConcerts.map((concert, idx) => {
                  const optionValue =
                    concert.id !== undefined ? String(concert.id) : "";
                  return (
                    <option
                      key={`${optionValue || concert.name}-${idx}`}
                      value={optionValue}
                    >
                      {concert.name}
                    </option>
                  );
                })}
              </select>
            </div>
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-[#21192F]">
              Concert Type <span className="text-red-500">*</span>
            </span>

            <div className="relative">
              <Ticket
                size={18}
                className="absolute left-4 top-3.5 text-[#35254E]"
              />
              <input
                required
                readOnly
                type="text"
                placeholder="Auto-filled from concert"
                value={form.concertType}
                className={`${readOnlyClass} pl-11`}
              />
            </div>
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label>
              <span className="mb-2 block text-sm font-semibold text-[#21192F]">
                Concert Date <span className="text-red-500">*</span>
              </span>
              <div className="mb-1 flex items-center gap-2 text-[#7913F7]">
                <CalendarDays size={16} />
                <span className="text-xs">From concert</span>
              </div>
              <input
                required
                readOnly
                type="date"
                value={form.concertDate}
                className={readOnlyClass}
              />
            </label>

            <label>
              <span className="mb-2 block text-sm font-semibold text-[#21192F]">
                Concert Time <span className="text-red-500">*</span>
              </span>
              <div className="mb-1 flex items-center gap-2 text-[#7913F7]">
                <Clock3 size={16} />
                <span className="text-xs">From concert</span>
              </div>
              <input
                required
                readOnly
                type="time"
                value={form.concertTime}
                className={readOnlyClass}
              />
            </label>
          </div>

          <label>
            <span className="mb-2 block text-sm font-semibold text-[#21192F]">
              Full Name <span className="text-red-500">*</span>
            </span>
            <div className="relative">
              <UserRound
                size={18}
                className="absolute left-4 top-3.5 text-[#35254E]"
              />
              <input
                required
                type="text"
                placeholder="Enter attendee's full name"
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                className={`${inputClass} pl-11`}
              />
            </div>
          </label>

          <label>
            <span className="mb-2 block text-sm font-semibold text-[#21192F]">
              Email Address <span className="text-red-500">*</span>
            </span>
            <div className="relative">
              <Mail
                size={18}
                className="absolute left-4 top-3.5 text-[#35254E]"
              />
              <input
                required
                type="email"
                placeholder="Enter email address"
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
                className={`${inputClass} pl-11`}
              />
            </div>
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label>
              <span className="mb-2 block text-sm font-semibold text-[#21192F]">
                Age Group <span className="text-red-500">*</span>
              </span>
              <div className="relative">
                <Users
                  size={18}
                  className="absolute left-4 top-3.5 text-[#35254E]"
                />
                <select
                  required
                  value={form.ageGroup}
                  onChange={(e) =>
                    updateField("ageGroup", e.target.value as AgeGroupKey)
                  }
                  className={`${inputClass} pl-11`}
                >
                  {AGE_GROUPS.map(({ key, label }) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </label>

            <label>
              <span className="mb-2 block text-sm font-semibold text-[#21192F]">
                Local vs. Traveling <span className="text-red-500">*</span>
              </span>
              <div className="relative">
                <MapPin
                  size={18}
                  className="absolute left-4 top-3.5 text-[#35254E]"
                />
                <select
                  required
                  value={form.fanOrigin}
                  onChange={(e) =>
                    updateField("fanOrigin", e.target.value as AttendeeOrigin)
                  }
                  className={`${inputClass} pl-11`}
                >
                  <option value="Local">Local</option>
                  <option value="Traveling">Traveling</option>
                </select>
              </div>
            </label>
          </div>

          <div>
            <span className="mb-2 block text-sm font-semibold text-[#21192F]">
              Registration ID
            </span>

            <div className="flex gap-2">
              <div
                className="flex flex-1 items-center gap-3 rounded-xl
                           border border-[#DACCF0] bg-[#F0E9FB]
                           px-4 py-3 font-semibold text-[#35254E]"
              >
                <Ticket size={18} />
                <span className="text-sm">{form.registrationId}</span>
              </div>

              {!editingAttendee && (
                <button
                  type="button"
                  aria-label="Regenerate registration ID"
                  onClick={() =>
                    updateField("registrationId", generateRegistrationId())
                  }
                  className="rounded-xl bg-[#EEE2FF] px-4 text-[#7913F7]
                             hover:bg-[#E5D1FF]"
                >
                  <RefreshCw size={19} />
                </button>
              )}
            </div>

            <p className="mt-2 text-xs text-[#766C8D]">
              Automatically generated. You can regenerate if needed.
            </p>
          </div>

          <div className="mt-4 border-t border-[#D7CAE9] pt-7">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-[#F0E7FF] p-3 text-[#7913F7]">
                  <CheckCircle2 size={23} />
                </div>

                <div>
                  <p className="text-sm font-bold text-[#21192F]">
                    Mark as Checked In
                  </p>
                  <p className="mt-1 text-xs text-[#766C8D]">
                    Register the attendee as already checked in.
                  </p>
                </div>
              </div>

              <input
                type="checkbox"
                role="switch"
                checked={form.checkedIn}
                onChange={(e) => updateField("checkedIn", e.target.checked)}
                className="h-5 w-5 cursor-pointer accent-[#7913F7]"
              />
            </label>
          </div>

          {saveError && (
            <p role="alert" className="text-sm text-red-600">
              {saveError}
            </p>
          )}

          <div className="mt-auto flex gap-3 pt-10">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="flex-1 rounded-xl border border-[#35254E]
               py-3 text-sm font-semibold text-[#35254E]
               hover:bg-purple-50 disabled:opacity-50 cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-[#7900F9] py-3
               text-sm font-semibold text-white
               hover:bg-[#6500D1]
               disabled:cursor-not-allowed
               disabled:opacity-50
               cursor-pointer"
            >
              {saving
                ? "Saving..."
                : editingAttendee
                  ? "Save Changes"
                  : "Add Attendee"}
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}

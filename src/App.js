import { useAuth } from "react-oidc-context";
import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, NavLink, Navigate } from "react-router-dom";
import logo from "./cityserve-logo.jpg";
import "./index.css";

const API_URL = "https://wbcfke1bch.execute-api.us-east-1.amazonaws.com/dev";

/* ── Device lookup database ───────────────────────────────────── */
// deviceType: laptop | desktop | tablet | mobile
// storageType: HDD | SSD | NVMe
// nistMethod: Clear | Purge | Destroy

const DEVICE_DB = [
  // iPhones
  { name: "iPhone 16 Pro / Pro Max",  deviceType: "mobile",  storageType: "SSD", nistMethod: "Purge" },
  { name: "iPhone 16 / Plus",         deviceType: "mobile",  storageType: "SSD", nistMethod: "Purge" },
  { name: "iPhone 15 Pro / Pro Max",  deviceType: "mobile",  storageType: "SSD", nistMethod: "Purge" },
  { name: "iPhone 15 / Plus",         deviceType: "mobile",  storageType: "SSD", nistMethod: "Purge" },
  { name: "iPhone 14 Pro / Pro Max",  deviceType: "mobile",  storageType: "SSD", nistMethod: "Purge" },
  { name: "iPhone 14 / Plus",         deviceType: "mobile",  storageType: "SSD", nistMethod: "Purge" },
  { name: "iPhone 13 Pro / Pro Max",  deviceType: "mobile",  storageType: "SSD", nistMethod: "Purge" },
  { name: "iPhone 13 / Mini",         deviceType: "mobile",  storageType: "SSD", nistMethod: "Purge" },
  { name: "iPhone 12 Pro / Pro Max",  deviceType: "mobile",  storageType: "SSD", nistMethod: "Purge" },
  { name: "iPhone 12 / Mini",         deviceType: "mobile",  storageType: "SSD", nistMethod: "Purge" },
  { name: "iPhone 11 Pro / Pro Max",  deviceType: "mobile",  storageType: "SSD", nistMethod: "Purge" },
  { name: "iPhone 11",                deviceType: "mobile",  storageType: "SSD", nistMethod: "Purge" },
  { name: "iPhone XS / XS Max",       deviceType: "mobile",  storageType: "SSD", nistMethod: "Purge" },
  { name: "iPhone XR",                deviceType: "mobile",  storageType: "SSD", nistMethod: "Purge" },
  { name: "iPhone X",                 deviceType: "mobile",  storageType: "SSD", nistMethod: "Purge" },
  { name: "iPhone SE (all models)",   deviceType: "mobile",  storageType: "SSD", nistMethod: "Purge" },
  { name: "iPhone 8 / 8 Plus",        deviceType: "mobile",  storageType: "SSD", nistMethod: "Purge" },
  { name: "iPhone 7 / 7 Plus",        deviceType: "mobile",  storageType: "SSD", nistMethod: "Purge" },
  { name: "iPhone 6s / 6s Plus",      deviceType: "mobile",  storageType: "SSD", nistMethod: "Purge" },
  // iPads
  { name: "iPad Pro (M4)",            deviceType: "tablet",  storageType: "NVMe", nistMethod: "Purge" },
  { name: "iPad Pro (M2 / M1)",       deviceType: "tablet",  storageType: "NVMe", nistMethod: "Purge" },
  { name: "iPad Pro (2018-2021)",      deviceType: "tablet",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "iPad Air (M2 / M1)",        deviceType: "tablet",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "iPad Air (4th / 5th gen)", deviceType: "tablet",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "iPad (9th / 10th gen)",    deviceType: "tablet",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "iPad Mini (6th gen)",      deviceType: "tablet",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "iPad Mini (5th gen)",      deviceType: "tablet",  storageType: "SSD",  nistMethod: "Purge" },
  // MacBooks
  { name: "MacBook Air (M3 / M2)",    deviceType: "laptop",  storageType: "NVMe", nistMethod: "Purge" },
  { name: "MacBook Air (M1)",         deviceType: "laptop",  storageType: "NVMe", nistMethod: "Purge" },
  { name: "MacBook Air (2017-2019)",   deviceType: "laptop",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "MacBook Pro (M3 / M2 / M1)", deviceType: "laptop", storageType: "NVMe", nistMethod: "Purge" },
  { name: "MacBook Pro (2016-2020)",   deviceType: "laptop",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "MacBook Pro (pre-2016)",    deviceType: "laptop",  storageType: "HDD",  nistMethod: "Clear" },
  // Chromebooks
  { name: "Chromebook (generic)",      deviceType: "laptop",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "HP Chromebook",             deviceType: "laptop",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "Dell Chromebook",           deviceType: "laptop",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "Lenovo Chromebook",         deviceType: "laptop",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "Acer Chromebook",           deviceType: "laptop",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "ASUS Chromebook",           deviceType: "laptop",  storageType: "SSD",  nistMethod: "Purge" },
  // Dell laptops
  { name: "Dell Latitude (2019+)",     deviceType: "laptop",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "Dell Latitude (pre-2019)",  deviceType: "laptop",  storageType: "HDD",  nistMethod: "Clear" },
  { name: "Dell XPS 13 / 15",         deviceType: "laptop",  storageType: "NVMe", nistMethod: "Purge" },
  { name: "Dell Inspiron (2018+)",     deviceType: "laptop",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "Dell Inspiron (pre-2018)",  deviceType: "laptop",  storageType: "HDD",  nistMethod: "Clear" },
  { name: "Dell OptiPlex (desktop)",   deviceType: "desktop", storageType: "HDD",  nistMethod: "Clear" },
  // HP laptops
  { name: "HP EliteBook (2018+)",      deviceType: "laptop",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "HP EliteBook (pre-2018)",   deviceType: "laptop",  storageType: "HDD",  nistMethod: "Clear" },
  { name: "HP ProBook (2018+)",        deviceType: "laptop",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "HP ProBook (pre-2018)",     deviceType: "laptop",  storageType: "HDD",  nistMethod: "Clear" },
  { name: "HP Pavilion (2019+)",       deviceType: "laptop",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "HP Pavilion (pre-2019)",    deviceType: "laptop",  storageType: "HDD",  nistMethod: "Clear" },
  { name: "HP EliteDesk (desktop)",    deviceType: "desktop", storageType: "HDD",  nistMethod: "Clear" },
  // Lenovo
  { name: "Lenovo ThinkPad (2019+)",   deviceType: "laptop",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "Lenovo ThinkPad (pre-2019)", deviceType: "laptop", storageType: "HDD",  nistMethod: "Clear" },
  { name: "Lenovo IdeaPad (2019+)",    deviceType: "laptop",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "Lenovo IdeaPad (pre-2019)", deviceType: "laptop",  storageType: "HDD",  nistMethod: "Clear" },
  { name: "Lenovo ThinkCentre (desktop)", deviceType: "desktop", storageType: "HDD", nistMethod: "Clear" },
  // Microsoft Surface
  { name: "Surface Pro (2017+)",       deviceType: "tablet",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "Surface Laptop (all)",      deviceType: "laptop",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "Surface Go (all)",          deviceType: "tablet",  storageType: "SSD",  nistMethod: "Purge" },
  // Android phones
  { name: "Samsung Galaxy S (any)",    deviceType: "mobile",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "Samsung Galaxy A (any)",    deviceType: "mobile",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "Google Pixel (any)",        deviceType: "mobile",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "OnePlus (any)",             deviceType: "mobile",  storageType: "SSD",  nistMethod: "Purge" },
  // Android tablets
  { name: "Samsung Galaxy Tab (any)",  deviceType: "tablet",  storageType: "SSD",  nistMethod: "Purge" },
  { name: "Amazon Fire tablet (any)",  deviceType: "tablet",  storageType: "SSD",  nistMethod: "Purge" },
];

function DeviceLookup({ onSelect }) {
  const [query, setQuery]   = useState("");
  const [open, setOpen]     = useState(false);

  const results = query.length >= 2
    ? DEVICE_DB.filter(d => d.name.toLowerCase().includes(query.toLowerCase())).slice(0, 8)
    : [];

  const pick = (device) => {
    onSelect(device);
    setQuery(device.name);
    setOpen(false);
  };

  const nistColors = { Clear: "#1e40af", Purge: "#5b21b6", Destroy: "#991b1b" };
  const nistBg     = { Clear: "#ede9fe", Purge: "#ede9fe", Destroy: "#fee2e2" };

  return (
    <div className="device-lookup">
      <input
        className="form-control"
        placeholder='Search device model, e.g. "iPhone 13" or "Chromebook"'
        value={query}
        onChange={e => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        autoComplete="off"
      />
      {open && results.length > 0 && (
        <div className="lookup-dropdown">
          {results.map((d, i) => (
            <button key={i} className="lookup-item" onMouseDown={() => pick(d)}>
              <span className="lookup-name">{d.name}</span>
              <span className="lookup-tags">
                <span className="lookup-tag">{d.deviceType}</span>
                <span className="lookup-tag">{d.storageType}</span>
                <span className="lookup-tag" style={{ background: nistBg[d.nistMethod], color: nistColors[d.nistMethod] }}>
                  NIST: {d.nistMethod}
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
      {query.length >= 2 && results.length === 0 && open && (
        <div className="lookup-dropdown">
          <div className="lookup-empty">No match found. Fill in the fields below manually.</div>
        </div>
      )}
    </div>
  );
}

/* ── Helpers ──────────────────────────────────────────────────── */

function StatusBadge({ status }) {
  const labels = {
    completed:       "Completed",
    intake:          "Intake",
    pending_destroy: "Pending Destroy",
    sanitizing:      "Sanitizing",
  };
  return (
    <span className={`badge badge-${status}`}>
      <span className="badge-dot" />
      {labels[status] ?? status}
    </span>
  );
}

function NistTag({ method }) {
  const labels = {
    Clear:   "Clear: overwrite",
    Purge:   "Purge: crypto erase",
    Destroy: "Destroy: physical",
  };
  return <span className={`nist-tag nist-${method}`}>{labels[method] ?? method}</span>;
}

/* ── Process step definitions ─────────────────────────────────── */

const a = (text) => ({ type: "action", text }); // checkbox step
const n = (text) => ({ type: "note",   text }); // info note, no checkbox

const PROCESS_STEPS = {
  Clear: {
    usb: [
      n("Leave the device fully assembled. The drive does not need to be removed."),
      a("Insert the ShredOS USB into any USB port on the device."),
      a("Power on the device and press the boot menu key: F12 (Dell/HP), F2 (Lenovo), or hold Option (Mac)."),
      a("Select the ShredOS USB as the boot device from the menu."),
      n("ShredOS will load and auto-detect the internal hard drive."),
      a("In the ShredOS terminal, set CITYSERVE_DEVICE_ID to this device's ID, then start nwipe."),
      a("Confirm the correct internal drive is selected. Do not select the USB stick."),
      n("nwipe will run the DoD overwrite pattern. This can take 30 to 90 minutes. Do not interrupt or power off."),
      n("When nwipe finishes, it will automatically report completion to the portal."),
      a("Confirm the portal shows this device as completed, then label and bag the device."),
    ],
    station: [
      a("Power off the device completely and unplug it."),
      a("Open the device casing and remove the hard drive (HDD). Ask a supervisor if you are unsure how."),
      a("Carry the HDD to the wiping station and connect it to the SATA dock."),
      a("At the wiping station terminal, set CITYSERVE_DEVICE_ID to this device's ID."),
      a("In nwipe, confirm the correct drive is highlighted before starting."),
      a("Start nwipe with the DoD overwrite pattern. Do not interrupt or power off the station."),
      n("This can take 30 to 90 minutes depending on the drive size."),
      n("When nwipe finishes, it will automatically report completion to the portal."),
      a("Confirm the portal shows this device as completed."),
      a("Label the drive with the device ID, today's date, and your initials."),
    ],
  },
  Purge: {
    usb: {
      SSD: [
        n("Leave the device fully assembled. The drive does not need to be removed."),
        a("Insert the ShredOS USB into any USB port on the device."),
        a("Power on the device and press the boot menu key: F12 (Dell/HP), F2 (Lenovo), or hold Option (Mac)."),
        a("Select the ShredOS USB as the boot device from the menu."),
        n("ShredOS will auto-detect the internal SSD."),
        a("In the ShredOS terminal, set CITYSERVE_DEVICE_ID to this device's ID, then start nwipe."),
        a("Confirm the correct internal drive is selected. Do not select the USB stick."),
        n("nwipe will run ATA Secure Erase on the SSD. This usually takes under 5 minutes. Do not interrupt."),
        n("When nwipe finishes, it will automatically report completion to the portal."),
        a("Confirm the portal shows this device as completed, then label and bag the device."),
      ],
      NVMe: [
        n("Leave the device fully assembled. The drive does not need to be removed."),
        a("Insert the ShredOS USB into any USB port on the device."),
        a("Power on the device and press the boot menu key: F12 (Dell/HP), F2 (Lenovo), or hold Option (Mac)."),
        a("Select the ShredOS USB as the boot device from the menu."),
        n("ShredOS will auto-detect the NVMe drive."),
        a("In the ShredOS terminal, set CITYSERVE_DEVICE_ID to this device's ID, then start nwipe."),
        a("Confirm the correct internal drive is selected. Do not select the USB stick."),
        n("nwipe will run NVMe crypto erase. This usually takes under 5 minutes. Do not interrupt."),
        n("When nwipe finishes, it will automatically report completion to the portal."),
        a("Confirm the portal shows this device as completed, then label and bag the device."),
      ],
    },
    station: {
      SSD: [
        a("Power off the device completely and unplug it."),
        a("Open the device casing and remove the SSD. Ask a supervisor if you are unsure how."),
        a("Carry the SSD to the wiping station and connect it to the SATA or USB dock."),
        a("At the wiping station terminal, set CITYSERVE_DEVICE_ID to this device's ID."),
        a("In nwipe, confirm the correct SSD is highlighted before starting."),
        a("Start nwipe with ATA Secure Erase."),
        n("This usually takes under 5 minutes. Do not interrupt."),
        n("When nwipe finishes, it will automatically report completion to the portal."),
        a("Confirm the portal shows this device as completed."),
        a("Label the drive with the device ID, today's date, and your initials."),
      ],
      NVMe: [
        a("Power off the device completely and unplug it."),
        a("Open the device casing and remove the NVMe drive. Ask a supervisor if you are unsure how."),
        a("Carry the NVMe drive to the wiping station and connect it via the NVMe enclosure or adapter."),
        a("At the wiping station terminal, set CITYSERVE_DEVICE_ID to this device's ID."),
        a("In nwipe, confirm the correct NVMe drive is highlighted before starting."),
        a("Start nwipe with NVMe crypto erase."),
        n("This usually takes under 5 minutes. Do not interrupt."),
        n("When nwipe finishes, it will automatically report completion to the portal."),
        a("Confirm the portal shows this device as completed."),
        a("Label the drive with the device ID, today's date, and your initials."),
      ],
    },
    mobile: [
      n("Make sure the device is fully charged or plugged in before starting."),
      a("Check if Find My iPhone or a Google account lock is active. If it is, ask a supervisor before continuing."),
      a("On iPhone: go to Settings > General > Transfer or Reset iPhone > Erase All Content and Settings."),
      a("On Android: go to Settings > System > Reset > Factory Reset."),
      a("Enter the device passcode when prompted."),
      a("Confirm the erase when asked."),
      n("The process will take several minutes. Wait for the device to fully restart."),
      a("Verify there are no personal photos, apps, accounts, or messages visible on the setup screen."),
      a("Label the device with the device ID, today's date, and your initials."),
    ],
    tablet: [
      n("Make sure the device is fully charged or plugged in before starting."),
      a("Check if Find My iPad or a Google account lock is active. If it is, ask a supervisor before continuing."),
      a("On iPad: go to Settings > General > Transfer or Reset iPad > Erase All Content and Settings."),
      a("On Android tablet: go to Settings > System > Reset > Factory Reset."),
      a("Enter the device passcode when prompted."),
      a("Confirm the erase when asked."),
      n("The process will take several minutes. Wait for the device to fully restart."),
      a("Verify there are no personal photos, apps, accounts, or messages visible on the setup screen."),
      a("Label the device with the device ID, today's date, and your initials."),
    ],
  },
  Destroy: [
    a("Power off the device completely and unplug it."),
    a("Open the device casing and remove the storage media."),
    a("Confirm with your supervisor before proceeding. Physical destruction is irreversible."),
    a("Transport the media to the approved physical destruction area."),
    a("Use only the approved shredding or degaussing equipment."),
    a("Verify the media is physically destroyed and unrecoverable."),
    a("Collect all fragments and seal them in a labeled destruction bag."),
    a("Label the bag with the device ID, today's date, and your initials."),
    a("Photograph the destroyed media if your supervisor requires documentation."),
  ],
};

function getSteps(device) {
  const { nistMethod, storageType, deviceType, wipeMethod } = device;
  if (nistMethod === "Destroy") return PROCESS_STEPS.Destroy;
  if (nistMethod === "Clear") {
    return wipeMethod === "station" ? PROCESS_STEPS.Clear.station : PROCESS_STEPS.Clear.usb;
  }
  if (nistMethod === "Purge") {
    if (deviceType === "mobile") return PROCESS_STEPS.Purge.mobile;
    if (deviceType === "tablet") return PROCESS_STEPS.Purge.tablet;
    const branch = wipeMethod === "station" ? PROCESS_STEPS.Purge.station : PROCESS_STEPS.Purge.usb;
    return storageType === "NVMe" ? branch.NVMe : branch.SSD;
  }
  return [];
}

/* ── Process confirmation modal ───────────────────────────────── */

function ProcessModal({ device, onConfirm, onCancel }) {
  const steps   = getSteps(device);
  const actions = steps.filter(s => s.type === "action");
  const [checked, setChecked] = useState(Array(actions.length).fill(false));

  const allChecked = checked.every(Boolean);
  const toggle = (i) => setChecked(c => c.map((v, idx) => idx === i ? !v : v));

  const methodColors = {
    Clear:   { bg: "#ede9fe", color: "#3d1870" },
    Purge:   { bg: "#ede9fe", color: "#5b21b6" },
    Destroy: { bg: "#fee2e2", color: "#991b1b" },
  };
  const mc = methodColors[device.nistMethod] ?? {};

  // Render steps, tracking a separate index for action items only
  let actionIdx = 0;

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">Sanitization checklist</h2>
            <p className="modal-subtitle">Check off each step as you complete it</p>
          </div>
          <button className="modal-close" onClick={onCancel}>✕</button>
        </div>

        <div className="modal-device-info">
          <div className="modal-device-row">
            <span className="modal-device-label">Device ID</span>
            <span className="cell-mono">{device.deviceId}</span>
          </div>
          <div className="modal-device-row">
            <span className="modal-device-label">Type</span>
            <span style={{ textTransform: "capitalize" }}>{device.deviceType}</span>
          </div>
          <div className="modal-device-row">
            <span className="modal-device-label">Storage</span>
            <span>{device.storageType}</span>
          </div>
          <div className="modal-device-row">
            <span className="modal-device-label">NIST method</span>
            <span className="nist-tag" style={{ background: mc.bg, color: mc.color }}>
              {device.nistMethod}
            </span>
          </div>
          <div className="modal-device-row">
            <span className="modal-device-label">Worker</span>
            <span>{device.assignedWorker}</span>
          </div>
        </div>

        {device.nistMethod === "Destroy" && (
          <div className="modal-warning">
            Physical destruction is irreversible. Confirm with your supervisor before proceeding.
          </div>
        )}

        <div className="modal-steps">
          {steps.map((step, i) => {
            if (step.type === "note") {
              return (
                <div key={i} className="modal-note">
                  <span className="modal-note-icon">ℹ</span>
                  <span className="modal-note-text">{step.text}</span>
                </div>
              );
            }
            const idx = actionIdx++;
            const done = checked[idx];
            return (
              <label key={i} className={`modal-step ${done ? "modal-step--done" : ""}`}>
                <input
                  type="checkbox"
                  className="modal-checkbox"
                  checked={done}
                  onChange={() => toggle(idx)}
                />
                <span className="modal-step-num">{done ? "✓" : idx + 1}</span>
                <span className="modal-step-text">{step.text}</span>
              </label>
            );
          })}
        </div>

        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button
            className="btn btn-primary"
            disabled={!allChecked}
            onClick={onConfirm}
          >
            {allChecked ? "Confirm and submit" : `${checked.filter(Boolean).length} of ${actions.length} steps completed`}
          </button>
        </div>
      </div>
    </div>
  );
}

function StepsChain({ steps }) {
  if (!steps || steps.length === 0) return <span className="cell-dim">None</span>;
  const last = steps[steps.length - 1];
  return (
    <div className="steps-summary">
      <span className="steps-count">{steps.length}</span>
      <span className="steps-last" title={steps.join(" › ")}>{last}</span>
    </div>
  );
}

/* ── Worker Portal ────────────────────────────────────────────── */

const EMPTY_ROW = { makeModel: "", serialNumber: "", deviceType: "", storageType: "", nistMethod: "", assignedWorker: "", notes: "" };

function WorkerPortal({ token }) {
  const [devices, setDevices]   = useState([]);
  const [form, setForm]         = useState({ deviceType: "", storageType: "", nistMethod: "", assignedWorker: "", serialNumber: "", makeModel: "", notes: "" });
  const [message, setMessage]         = useState("");
  const [submitting, setSubmitting]   = useState(false);
  const [processModal, setProcessModal] = useState(null);
  const [wipeMethod, setWipeMethod]   = useState(""); // "usb" | "station" | "factory-reset"
  const [intakeMode, setIntakeMode]   = useState("single"); // "single" | "batch"
  const [batchRows, setBatchRows]     = useState([{ ...EMPTY_ROW }]);
  const [batchSubmitting, setBatchSubmitting] = useState(false);
  const [batchMessage, setBatchMessage] = useState("");

  const handleWipeMethod = (method) => {
    setWipeMethod(method);
    if (method === "factory-reset") {
      setForm(f => ({ ...f, deviceType: "", storageType: "SSD", nistMethod: "Purge" }));
    } else {
      setForm(f => ({ ...f, storageType: "", nistMethod: "", deviceType: "" }));
    }
  };

  // Filters & sort
  const [search,       setSearch]       = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterNist,   setFilterNist]   = useState("");
  const [filterType,   setFilterType]   = useState("");
  const [sortCol,      setSortCol]      = useState("createdAt");
  const [sortDir,      setSortDir]      = useState("desc");

  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);

  const headers = { "Content-Type": "application/json", Authorization: token };

  const fetchDevices = async () => {
    try {
      const res  = await fetch(`${API_URL}/devices`, { headers });
      const data = await res.json();
      setDevices(data.devices ?? []);
      setLastUpdated(new Date());
    } catch (_) {}
  };

  const refresh = async () => {
    setRefreshing(true);
    await fetchDevices();
    setRefreshing(false);
  };

  useEffect(() => {
    fetchDevices();
  }, []); // eslint-disable-line

  const handleSubmit = async () => {
    if (!form.deviceType || !form.storageType || !form.nistMethod || !form.assignedWorker || !form.serialNumber) return;
    setSubmitting(true);
    try {
      const res  = await fetch(`${API_URL}/devices`, { method: "POST", headers, body: JSON.stringify({ ...form, wipeMethod }) });
      const data = await res.json();
      setMessage(`Device ${data.deviceId} registered successfully.`);
      setTimeout(() => setMessage(""), 4000);
      setForm({ deviceType: "", storageType: "", nistMethod: "", assignedWorker: "", serialNumber: "", makeModel: "", notes: "" });
      setWipeMethod("");
      fetchDevices();
    } finally {
      setSubmitting(false);
    }
  };

  const updateBatchRow = (i, field, value) =>
    setBatchRows(rows => rows.map((r, idx) => idx === i ? { ...r, [field]: value } : r));

  const addBatchRow = () => setBatchRows(rows => [...rows, { ...EMPTY_ROW }]);

  const duplicateBatchRow = (i) => setBatchRows(rows => {
    const copy = { ...rows[i], serialNumber: "", notes: "" };
    return [...rows.slice(0, i + 1), copy, ...rows.slice(i + 1)];
  });

  const removeBatchRow = (i) => setBatchRows(rows => rows.filter((_, idx) => idx !== i));

  const handleBatchSubmit = async () => {
    const valid = batchRows.filter(r => r.deviceType && r.storageType && r.nistMethod && r.assignedWorker && r.serialNumber);
    if (valid.length === 0) return;
    setBatchSubmitting(true);
    try {
      const results = await Promise.all(
        valid.map(r =>
          fetch(`${API_URL}/devices`, { method: "POST", headers, body: JSON.stringify({ ...r, wipeMethod }) }).then(res => res.json())
        )
      );
      setBatchMessage(`${results.length} device${results.length !== 1 ? "s" : ""} registered successfully.`);
      setTimeout(() => setBatchMessage(""), 4000);
      setBatchRows([{ ...EMPTY_ROW }]);
      fetchDevices();
    } finally {
      setBatchSubmitting(false);
    }
  };

  const processDevice = async (device) => {
    await fetch(`${API_URL}/devices/process`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        nistMethod: device.nistMethod,
        device: { deviceId: device.deviceId, createdAt: device.createdAt, status: device.status, step: device.nistMethod },
      }),
    });
    setMessage(`Sanitization started for ${device.deviceId}.`);
    fetchDevices();
  };

  const nistHints = {
    Clear:   "Overwrites storage media. Suitable for HDDs.",
    Purge:   "Cryptographic erase. Suitable for SSDs and NVMe.",
    Destroy: "Physical destruction. Irreversible.",
  };

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Device Intake</h1>
        <p className="page-subtitle">Register incoming devices and initiate NIST-compliant sanitization</p>
      </div>

      {/* Intake form */}
      <div className="card section-gap">
        <div className="card-header">
          <h2 className="card-title">
            <span className="card-title-icon">＋</span>
            New device registration
          </h2>
          <div className="intake-mode-toggle">
            <button
              className={`intake-mode-btn ${intakeMode === "single" ? "intake-mode-btn--active" : ""}`}
              onClick={() => setIntakeMode("single")}
              type="button"
            >Single device</button>
            <button
              className={`intake-mode-btn ${intakeMode === "batch" ? "intake-mode-btn--active" : ""}`}
              onClick={() => setIntakeMode("batch")}
              type="button"
            >Batch import</button>
          </div>
        </div>
        <div className="card-body">
          {intakeMode === "single" && message && (
            <div className="alert alert-success">
              <span className="alert-icon">✓</span>
              {message}
            </div>
          )}
          {intakeMode === "batch" && batchMessage && (
            <div className="alert alert-success">
              <span className="alert-icon">✓</span>
              {batchMessage}
            </div>
          )}

          {intakeMode === "batch" && (
            <div className="batch-intake">
              <p className="nist-hint" style={{ marginBottom: 12 }}>
                Enter one row per device. All rows with a device type, storage, NIST method, worker, and serial number will be submitted together.
              </p>
              <div className="batch-table-wrap">
                <table className="batch-table">
                  <thead>
                    <tr>
                      <th>Make / Model</th>
                      <th>Serial no. *</th>
                      <th>Device type *</th>
                      <th>Storage *</th>
                      <th>NIST method *</th>
                      <th>Assigned worker *</th>
                      <th>Notes</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {batchRows.map((row, i) => (
                      <tr key={i}>
                        <td><input className="form-control form-control-sm" placeholder="e.g. Dell Latitude 5510" value={row.makeModel} onChange={e => updateBatchRow(i, "makeModel", e.target.value)} /></td>
                        <td><input className="form-control form-control-sm" placeholder="Serial no." value={row.serialNumber} onChange={e => updateBatchRow(i, "serialNumber", e.target.value)} /></td>
                        <td>
                          <select className="form-control form-control-sm" value={row.deviceType} onChange={e => updateBatchRow(i, "deviceType", e.target.value)}>
                            <option value="">Type…</option>
                            <option value="laptop">Laptop</option>
                            <option value="desktop">Desktop</option>
                            <option value="tablet">Tablet</option>
                            <option value="mobile">Mobile</option>
                          </select>
                        </td>
                        <td>
                          <select className="form-control form-control-sm" value={row.storageType} onChange={e => updateBatchRow(i, "storageType", e.target.value)}>
                            <option value="">Storage…</option>
                            <option value="HDD">HDD</option>
                            <option value="SSD">SSD</option>
                            <option value="NVMe">NVMe</option>
                          </select>
                        </td>
                        <td>
                          <select className="form-control form-control-sm" value={row.nistMethod} onChange={e => updateBatchRow(i, "nistMethod", e.target.value)}>
                            <option value="">Method…</option>
                            <option value="Clear">Clear</option>
                            <option value="Purge">Purge</option>
                            <option value="Destroy">Destroy</option>
                          </select>
                        </td>
                        <td><input className="form-control form-control-sm" placeholder="Worker name" value={row.assignedWorker} onChange={e => updateBatchRow(i, "assignedWorker", e.target.value)} /></td>
                        <td><input className="form-control form-control-sm" placeholder="Optional notes" value={row.notes} onChange={e => updateBatchRow(i, "notes", e.target.value)} /></td>
                        <td>
                          <div style={{ display: "flex", gap: 4 }}>
                            <button className="btn btn-ghost btn-sm" onClick={() => duplicateBatchRow(i)} title="Duplicate row (clears serial no. and notes)">⧉</button>
                            <button className="btn btn-ghost btn-sm" onClick={() => removeBatchRow(i)} disabled={batchRows.length === 1} title="Remove row">✕</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="batch-actions">
                <button className="btn btn-ghost btn-sm" onClick={addBatchRow} type="button">+ Add row</button>
                <button
                  className="btn btn-primary"
                  onClick={handleBatchSubmit}
                  disabled={batchSubmitting || batchRows.every(r => !r.serialNumber || !r.deviceType || !r.storageType || !r.nistMethod || !r.assignedWorker)}
                >
                  {batchSubmitting ? "Registering…" : `Register ${batchRows.filter(r => r.serialNumber && r.deviceType && r.storageType && r.nistMethod && r.assignedWorker).length || ""} device${batchRows.filter(r => r.serialNumber && r.deviceType && r.storageType && r.nistMethod && r.assignedWorker).length !== 1 ? "s" : ""}`}
                </button>
              </div>
            </div>
          )}

          {intakeMode === "single" && (
          <>
          {/* Step 1: Wipe method */}
          <div className="form-group" style={{ marginBottom: 20 }}>
            <label className="form-label">Step 1 — How will this device be wiped?</label>
            <div className="wipe-method-cards">
              <button
                className={`wipe-method-card ${wipeMethod === "usb" ? "wipe-method-card--active" : ""}`}
                onClick={() => handleWipeMethod("usb")}
                type="button"
              >
                <span className="wipe-method-icon">💻</span>
                <span className="wipe-method-title">Boot from USB</span>
                <span className="wipe-method-desc">Plug the ShredOS USB into the laptop or desktop and boot from it. Drive stays inside the device.</span>
              </button>
              <button
                className={`wipe-method-card ${wipeMethod === "station" ? "wipe-method-card--active" : ""}`}
                onClick={() => handleWipeMethod("station")}
                type="button"
              >
                <span className="wipe-method-icon">🔧</span>
                <span className="wipe-method-title">Wiping station</span>
                <span className="wipe-method-desc">Remove the drive from the device and connect it to the dedicated wiping station dock.</span>
              </button>
              <button
                className={`wipe-method-card ${wipeMethod === "factory-reset" ? "wipe-method-card--active" : ""}`}
                onClick={() => handleWipeMethod("factory-reset")}
                type="button"
              >
                <span className="wipe-method-icon">📱</span>
                <span className="wipe-method-title">Factory reset</span>
                <span className="wipe-method-desc">For phones and tablets. Perform a factory reset directly on the device through its settings.</span>
              </button>
            </div>
          </div>

          {/* Steps 2+ only show once wipe method is chosen */}
          {wipeMethod && (
            <>
              <div className="form-group" style={{ marginBottom: 16 }}>
                <label className="form-label">Step 2 — Device lookup</label>
                <DeviceLookup onSelect={d => setForm(f => ({ ...f, deviceType: d.deviceType, storageType: d.storageType, nistMethod: d.nistMethod, makeModel: d.name }))} />
                <p className="nist-hint">Start typing the device model to auto-fill the fields below.</p>
              </div>

              <div className="intake-form">
                <div className="form-group">
                  <label className="form-label">Device type</label>
                  <select
                    className="form-control"
                    value={form.deviceType}
                    onChange={e => setForm({ ...form, deviceType: e.target.value })}
                  >
                    <option value="" disabled>Select type…</option>
                    {wipeMethod === "factory-reset" ? (
                      <>
                        <option value="mobile">Phone</option>
                        <option value="tablet">Tablet</option>
                      </>
                    ) : (
                      <>
                        <option value="laptop">Laptop</option>
                        <option value="desktop">Desktop</option>
                      </>
                    )}
                  </select>
                </div>

                {wipeMethod !== "factory-reset" ? (
                  <>
                    <div className="form-group">
                      <label className="form-label">Storage type</label>
                      <select
                        className="form-control"
                        value={form.storageType}
                        onChange={e => setForm({ ...form, storageType: e.target.value })}
                      >
                        <option value="" disabled>Select storage…</option>
                        <option value="HDD">HDD (hard disk — older devices)</option>
                        <option value="SSD">SSD (solid state — most modern laptops)</option>
                        <option value="NVMe">NVMe (fastest SSD — newer laptops)</option>
                      </select>
                      <p className="nist-hint">Not sure? Use the device lookup above or check the label on the drive.</p>
                    </div>

                    <div className="form-group">
                      <label className="form-label">NIST sanitization method</label>
                      <select
                        className="form-control"
                        value={form.nistMethod}
                        onChange={e => setForm({ ...form, nistMethod: e.target.value })}
                      >
                        <option value="" disabled>Select method…</option>
                        <option value="Clear">Clear (HDD overwrite)</option>
                        <option value="Purge">Purge (SSD/NVMe crypto erase)</option>
                        <option value="Destroy">Destroy (physical)</option>
                      </select>
                      {form.nistMethod && (
                        <p className="nist-hint">{nistHints[form.nistMethod]}</p>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="form-group">
                    <label className="form-label">Sanitization method</label>
                    <div className="form-control" style={{ background: "var(--gray-50)", color: "var(--gray-500)", display: "flex", alignItems: "center" }}>
                      Factory reset (Purge) — auto-selected for phones and tablets
                    </div>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Assigned worker</label>
                  <input
                    className="form-control"
                    placeholder="Full name…"
                    value={form.assignedWorker}
                    onChange={e => setForm({ ...form, assignedWorker: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Serial number <span className="field-required">Required for NIST compliance</span></label>
                  <input
                    className="form-control"
                    placeholder="Found on label on bottom of device or inside battery bay…"
                    value={form.serialNumber}
                    onChange={e => setForm({ ...form, serialNumber: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Make and model <span className="field-auto">Auto-filled from lookup</span></label>
                  <input
                    className="form-control"
                    placeholder="e.g. Dell Latitude 5510…"
                    value={form.makeModel}
                    onChange={e => setForm({ ...form, makeModel: e.target.value })}
                  />
                </div>

                <div className="form-group span-2">
                  <label className="form-label">Notes <span className="field-auto">Optional</span></label>
                  <input
                    className="form-control"
                    placeholder="e.g. drive missing, device locked, screen cracked…"
                    value={form.notes}
                    onChange={e => setForm({ ...form, notes: e.target.value })}
                  />
                </div>

                <div className="form-group span-2 form-actions">
                  <button
                    className="btn btn-primary"
                    onClick={handleSubmit}
                    disabled={submitting || !form.deviceType || !form.storageType || !form.nistMethod || !form.assignedWorker || !form.serialNumber}
                  >
                    {submitting ? "Registering…" : "Register device"}
                  </button>
                </div>
              </div>
            </>
          )}
          </>
          )}
        </div>
      </div>

      {/* Device list */}
      {(() => {
        const handleSort = (col) => {
          if (sortCol === col) setSortDir(d => d === "asc" ? "desc" : "asc");
          else { setSortCol(col); setSortDir("asc"); }
        };
        const q = search.toLowerCase();
        const filtered = devices
          .filter(d =>
            (!filterStatus || d.status === filterStatus) &&
            (!filterNist   || d.nistMethod === filterNist) &&
            (!filterType   || d.deviceType === filterType) &&
            (!q            || d.deviceId?.toLowerCase().includes(q) || d.assignedWorker?.toLowerCase().includes(q))
          )
          .sort((a, b) => {
            const fn  = SORT_KEYS[sortCol] ?? (() => "");
            const cmp = fn(a) < fn(b) ? -1 : fn(a) > fn(b) ? 1 : 0;
            return sortDir === "asc" ? cmp : -cmp;
          });
        const hasFilters = search || filterStatus || filterNist || filterType;

        return (
          <div className="card">
            <div className="card-header">
              <h2 className="card-title">My assigned devices</h2>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                {lastUpdated && (
                  <span className="card-subtitle">Updated {lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                )}
                <span className="card-subtitle">
                  {filtered.length !== devices.length
                    ? `${filtered.length} of ${devices.length} total`
                    : `${devices.length} total`}
                </span>
                <button className={`btn-refresh ${refreshing ? "btn-refresh--spinning" : ""}`} onClick={refresh} title="Refresh">↻</button>
              </div>
            </div>

            <div className="filter-bar">
              <input
                className="form-control filter-search"
                placeholder="Search device ID or worker…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              <select className="form-control filter-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                <option value="">All statuses</option>
                <option value="intake">Intake</option>
                <option value="sanitizing">Sanitizing</option>
                <option value="pending_destroy">Pending destroy</option>
                <option value="completed">Completed</option>
              </select>
              <select className="form-control filter-select" value={filterNist} onChange={e => setFilterNist(e.target.value)}>
                <option value="">All NIST methods</option>
                <option value="Clear">Clear</option>
                <option value="Purge">Purge</option>
                <option value="Destroy">Destroy</option>
              </select>
              <select className="form-control filter-select" value={filterType} onChange={e => setFilterType(e.target.value)}>
                <option value="">All device types</option>
                <option value="laptop">Laptop</option>
                <option value="desktop">Desktop</option>
                <option value="tablet">Tablet</option>
                <option value="mobile">Mobile</option>
              </select>
              {hasFilters && (
                <button className="btn btn-ghost btn-sm" onClick={() => { setSearch(""); setFilterStatus(""); setFilterNist(""); setFilterType(""); }}>Clear</button>
              )}
            </div>

            {devices.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">📦</div>
                <div className="empty-state-text">No devices yet</div>
                <div className="empty-state-sub">Register a device above to get started</div>
              </div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">🔍</div>
                <div className="empty-state-text">No matching devices</div>
                <div className="empty-state-sub">Try adjusting your filters</div>
              </div>
            ) : (
              <div className="table-wrap table-scroll">
                <table>
                  <thead>
                    <tr>
                      {[
                        { key: "deviceId",      label: "Device ID" },
                        { key: "makeModel",     label: "Make / Model" },
                        { key: "serialNumber",  label: "Serial no." },
                        { key: "deviceType",    label: "Type" },
                        { key: "storageType",   label: "Storage" },
                        { key: "nistMethod",    label: "NIST method" },
                        { key: "status",        label: "Status" },
                        { key: "assignedWorker", label: "Worker" },
                      ].map(({ key, label }) => (
                        <th key={key} className="th-sortable" onClick={() => handleSort(key)}>
                          {label} <SortIcon col={key} sortCol={sortCol} sortDir={sortDir} />
                        </th>
                      ))}
                      <th>Notes</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map(d => (
                      <tr key={d.deviceId}>
                        <td><span className="cell-mono">{d.deviceId}</span></td>
                        <td>{d.makeModel || <span className="cell-dim">Unknown</span>}</td>
                        <td><span className="cell-mono">{d.serialNumber || <span className="cell-dim">Not recorded</span>}</span></td>
                        <td style={{ textTransform: "capitalize" }}>{d.deviceType}</td>
                        <td>{d.storageType}</td>
                        <td><NistTag method={d.nistMethod} /></td>
                        <td><StatusBadge status={d.status} /></td>
                        <td>{d.assignedWorker}</td>
                        <td>{d.notes ? <span className="cell-note" title={d.notes}>{d.notes}</span> : <span className="cell-dim">—</span>}</td>
                        <td>
                          <button
                            className="btn btn-outline btn-sm"
                            disabled={d.status === "completed" || d.status === "sanitizing"}
                            onClick={() => setProcessModal({ ...d, wipeMethod: d.wipeMethod || wipeMethod })}
                          >
                            {d.status === "completed"
                              ? "✓ Done"
                              : d.status === "sanitizing"
                              ? "Processing…"
                              : "Start process"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })()}

      {processModal && (
        <ProcessModal
          device={processModal}
          onCancel={() => setProcessModal(null)}
          onConfirm={() => {
            processDevice(processModal);
            setProcessModal(null);
          }}
        />
      )}
    </div>
  );
}

/* ── Supervisor Dashboard ─────────────────────────────────────── */

const SORT_KEYS = {
  deviceId:       d => d.deviceId ?? "",
  deviceType:     d => d.deviceType ?? "",
  makeModel:      d => d.makeModel ?? "",
  serialNumber:   d => d.serialNumber ?? "",
  storageType:    d => d.storageType ?? "",
  nistMethod:     d => d.nistMethod ?? "",
  assignedWorker: d => d.assignedWorker ?? "",
  createdAt:      d => d.createdAt ?? "",
  status:         d => d.status ?? "",
};

function SortIcon({ col, sortCol, sortDir }) {
  if (sortCol !== col) return <span className="sort-icon sort-icon--idle">⇅</span>;
  return <span className="sort-icon sort-icon--active">{sortDir === "asc" ? "↑" : "↓"}</span>;
}

function SupervisorDashboard({ token }) {
  const [devices, setDevices] = useState([]);
  const [stats, setStats]     = useState({ total: 0, completed: 0, intake: 0, pending_destroy: 0, sanitizing: 0 });

  // Filters
  const [search,     setSearch]     = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterNist,   setFilterNist]   = useState("");
  const [filterType,   setFilterType]   = useState("");

  // Sort
  const [sortCol, setSortCol] = useState("createdAt");
  const [sortDir, setSortDir] = useState("desc");

  // Refresh state
  const [refreshing,   setRefreshing]   = useState(false);
  const [lastUpdated,  setLastUpdated]  = useState(null);

  const headers = { "Content-Type": "application/json", Authorization: token };

  const fetchDevices = async () => {
    try {
      const res  = await fetch(`${API_URL}/devices`, { headers });
      const data = await res.json();
      const all  = data.devices ?? [];
      setDevices(all);
      setStats({
        total:           all.length,
        completed:       all.filter(d => d.status === "completed").length,
        intake:          all.filter(d => d.status === "intake").length,
        pending_destroy: all.filter(d => d.status === "pending_destroy").length,
        sanitizing:      all.filter(d => d.status === "sanitizing").length,
      });
      setLastUpdated(new Date());
    } catch (_) {}
  };

  const refresh = async () => {
    setRefreshing(true);
    await fetchDevices();
    setRefreshing(false);
  };

  useEffect(() => {
    fetchDevices();
  }, []); // eslint-disable-line

  const confirmDestroy = async (device) => {
    await fetch(`${API_URL}/devices/confirm-destroy`, {
      method: "POST",
      headers,
      body: JSON.stringify({ deviceId: device.deviceId, createdAt: device.createdAt }),
    });
    fetchDevices();
  };

  const exportCSV = () => {
    const cols = ["deviceId", "makeModel", "serialNumber", "deviceType", "storageType", "nistMethod", "assignedWorker", "status", "createdAt", "wipeTimestamp", "autoReported", "certUrl"];
    const header = cols.join(",");
    const escape = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = filtered.map(d => cols.map(c => escape(d[c])).join(","));
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cityserve-devices-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const generateCert = async (device) => {
    const win = window.open("", "_blank");
    const res  = await fetch(`${API_URL}/devices/cert`, {
      method: "POST",
      headers,
      body: JSON.stringify({ deviceId: device.deviceId, createdAt: device.createdAt }),
    });
    const data = await res.json();
    if (data.certUrl) {
      if (win) win.location.href = data.certUrl;
      else window.open(data.certUrl, "_blank");
    } else if (win) {
      win.close();
    }
    fetchDevices();
  };

  const handleSort = (col) => {
    if (sortCol === col) {
      setSortDir(d => d === "asc" ? "desc" : "asc");
    } else {
      setSortCol(col);
      setSortDir("asc");
    }
  };

  const q = search.toLowerCase();
  const filtered = devices
    .filter(d =>
      (!filterStatus || d.status === filterStatus) &&
      (!filterNist   || d.nistMethod === filterNist) &&
      (!filterType   || d.deviceType === filterType) &&
      (!q            || d.deviceId?.toLowerCase().includes(q) || d.assignedWorker?.toLowerCase().includes(q))
    )
    .sort((a, b) => {
      const fn  = SORT_KEYS[sortCol] ?? (() => "");
      const av  = fn(a);
      const bv  = fn(b);
      const cmp = av < bv ? -1 : av > bv ? 1 : 0;
      return sortDir === "asc" ? cmp : -cmp;
    });

  const hasFilters = search || filterStatus || filterNist || filterType;
  const clearFilters = () => { setSearch(""); setFilterStatus(""); setFilterNist(""); setFilterType(""); };

  const completeRate = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

  return (
    <div className="page-content">
      <div className="page-header">
        <h1 className="page-title">Compliance Overview</h1>
        <p className="page-subtitle">NIST SP 800-88 device sanitization status across all workers</p>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card blue">
          <div className="stat-header">
            <span className="stat-label">Total devices</span>
            <span className="stat-dot" />
          </div>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-meta">All registered devices</div>
        </div>
        <div className="stat-card green">
          <div className="stat-header">
            <span className="stat-label">Completed</span>
            <span className="stat-dot" />
          </div>
          <div className="stat-value">{stats.completed}</div>
          <div className="stat-meta">{completeRate}% completion rate</div>
        </div>
        <div className="stat-card red">
          <div className="stat-header">
            <span className="stat-label">Pending destroy</span>
            <span className="stat-dot" />
          </div>
          <div className="stat-value">{stats.pending_destroy}</div>
          <div className="stat-meta">Awaiting physical disposal</div>
        </div>
        <div className="stat-card amber">
          <div className="stat-header">
            <span className="stat-label">In progress</span>
            <span className="stat-dot" />
          </div>
          <div className="stat-value">{stats.sanitizing}</div>
          <div className="stat-meta">Currently sanitizing</div>
        </div>
      </div>

      {/* Device table */}
      <div className="card">
        <div className="card-header">
          <h2 className="card-title">All devices</h2>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {lastUpdated && (
              <span className="card-subtitle">Updated {lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
            )}
            <span className="card-subtitle">
              {filtered.length !== devices.length
                ? `${filtered.length} of ${devices.length} records`
                : `${devices.length} records`}
            </span>
            <button className={`btn-refresh ${refreshing ? "btn-refresh--spinning" : ""}`} onClick={refresh} title="Refresh">↻</button>
            <button className="btn btn-ghost btn-sm" onClick={exportCSV} disabled={filtered.length === 0} title="Export to CSV">Export CSV</button>
          </div>
        </div>

        {/* Filter bar */}
        <div className="filter-bar">
          <input
            className="form-control filter-search"
            placeholder="Search device ID or worker…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <select className="form-control filter-select" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="intake">Intake</option>
            <option value="sanitizing">Sanitizing</option>
            <option value="pending_destroy">Pending destroy</option>
            <option value="completed">Completed</option>
          </select>
          <select className="form-control filter-select" value={filterNist} onChange={e => setFilterNist(e.target.value)}>
            <option value="">All NIST methods</option>
            <option value="Clear">Clear</option>
            <option value="Purge">Purge</option>
            <option value="Destroy">Destroy</option>
          </select>
          <select className="form-control filter-select" value={filterType} onChange={e => setFilterType(e.target.value)}>
            <option value="">All device types</option>
            <option value="laptop">Laptop</option>
            <option value="desktop">Desktop</option>
            <option value="tablet">Tablet</option>
            <option value="mobile">Mobile</option>
          </select>
          {hasFilters && (
            <button className="btn btn-ghost btn-sm" onClick={clearFilters}>Clear</button>
          )}
        </div>

        {devices.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🗂</div>
            <div className="empty-state-text">No devices registered</div>
            <div className="empty-state-sub">Workers can register devices from the Worker Portal</div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🔍</div>
            <div className="empty-state-text">No matching devices</div>
            <div className="empty-state-sub">Try adjusting your filters</div>
          </div>
        ) : (
          <div className="table-wrap table-scroll">
            <table>
              <thead>
                <tr>
                  {[
                    { key: "deviceId",       label: "Device ID" },
                    { key: "makeModel",      label: "Make / Model" },
                    { key: "serialNumber",   label: "Serial no." },
                    { key: "storageType",    label: "Storage" },
                    { key: "nistMethod",     label: "NIST method" },
                    { key: "assignedWorker", label: "Worker" },
                    { key: "createdAt",      label: "Registered" },
                    { key: "status",         label: "Status" },
                  ].map(({ key, label }) => (
                    <th key={key} className="th-sortable" onClick={() => handleSort(key)}>
                      {label} <SortIcon col={key} sortCol={sortCol} sortDir={sortDir} />
                    </th>
                  ))}
                  <th>Notes</th>
                  <th>Steps</th>
                  <th>Wipe source</th>
                  <th>Certificate / Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(d => (
                  <tr key={d.deviceId}>
                    <td><span className="cell-mono">{d.deviceId}</span></td>
                    <td>{d.makeModel || <span className="cell-dim">Unknown</span>}</td>
                    <td><span className="cell-mono">{d.serialNumber || <span className="cell-dim">Not recorded</span>}</span></td>
                    <td>{d.storageType}</td>
                    <td><NistTag method={d.nistMethod} /></td>
                    <td>{d.assignedWorker}</td>
                    <td className="cell-dim">{new Date(d.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</td>
                    <td><StatusBadge status={d.status} /></td>
                    <td>{d.notes ? <span className="cell-note" title={d.notes}>{d.notes}</span> : <span className="cell-dim">—</span>}</td>
                    <td><StepsChain steps={d.steps} /></td>
                    <td>
                      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        {d.wipeMethod && <span style={{ textTransform: "capitalize", fontSize: 13 }}>{d.wipeMethod.replace("-", " ")}</span>}
                        {d.autoReported && (
                          <span className="badge-auto-reported" title={`Auto-reported by nwipe at ${d.wipeTimestamp ?? "unknown time"}`}>
                            Auto-reported
                          </span>
                        )}
                        {!d.wipeMethod && !d.autoReported && <span className="cell-dim">—</span>}
                      </div>
                    </td>
                    <td>
                      {d.status === "completed" ? (
                        d.certUrl ? (
                          <a href={d.certUrl} target="_blank" rel="noreferrer" className="cert-link">
                            View cert ↗
                          </a>
                        ) : (
                          <button className="btn btn-primary btn-sm" onClick={() => generateCert(d)}>
                            Generate cert
                          </button>
                        )
                      ) : d.status === "pending_destroy" ? (
                        <button className="btn btn-danger btn-sm" onClick={() => confirmDestroy(d)}>
                          Confirm destroyed
                        </button>
                      ) : (
                        <span className="not-ready">Not ready</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── App shell ────────────────────────────────────────────────── */

function AppShell({ auth }) {
  const token       = auth.user?.id_token;
  const groups      = auth.user?.profile?.['cognito:groups'] ?? [];
  const isSupervisor = groups.includes('supervisors');

  return (
    <BrowserRouter>
      <div className="app-shell">
        {/* Mission context strip */}
        <div className="mission-strip">
          <strong>CityServe</strong> · Secure IT asset disposition for nonprofit organizations ·{" "}
          Powered by <strong>AWS</strong>
        </div>

        {/* Top nav */}
        <nav className="topnav">
          <div className="topnav-inner">
            <div className="brand">
              <img src={logo} alt="CityServe" className="brand-mark" />
              <div className="brand-text">
                <span className="brand-name">CityServe Portal</span>
                <span className="brand-sub">Device management</span>
              </div>
            </div>

            <div className="nav-links">
              <NavLink
                to="/"
                end
                className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}
              >
                Worker Portal
              </NavLink>
              {isSupervisor && (
                <NavLink
                  to="/supervisor"
                  className={({ isActive }) => "nav-link" + (isActive ? " active" : "")}
                >
                  Supervisor Dashboard
                </NavLink>
              )}
              <div className="nav-divider" />
              <button className="btn-signout" onClick={() => auth.removeUser()}>
                Sign out
              </button>
            </div>
          </div>
        </nav>

        <Routes>
          <Route path="/"           element={<WorkerPortal token={token} />} />
          <Route path="/supervisor" element={isSupervisor ? <SupervisorDashboard token={token} /> : <Navigate to="/" replace />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

/* ── Root ─────────────────────────────────────────────────────── */

function App() {
  const auth = useAuth();

  if (auth.isLoading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
        Loading…
      </div>
    );
  }

  if (auth.error) {
    return (
      <div className="loading-screen">
        <p style={{ color: "#dc2626" }}>Authentication error: {auth.error.message}</p>
      </div>
    );
  }

  if (auth.isAuthenticated) {
    return <AppShell auth={auth} />;
  }

  return (
    <div className="signin-page">
      <div className="signin-card">
        <img src={logo} alt="CityServe" className="signin-logo" />
        <p className="signin-eyebrow">Nonprofit IT compliance</p>
        <h1 className="signin-title">CityServe Device Portal</h1>
        <p className="signin-desc">
          Secure, <strong>NIST SP 800-88</strong> compliant data sanitization tracking
          for nonprofit IT asset disposition, powered by AWS.
        </p>
        <button className="btn-signin" onClick={() => auth.signinRedirect()}>
          Sign in with your organization
        </button>
        <p className="signin-tagline">End-to-end compliance · Audit certificates · Role-based access</p>
      </div>
    </div>
  );
}

export default App;

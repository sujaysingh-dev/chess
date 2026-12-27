"use client";
import { useEffect, useRef } from "react";

export default function Popup({ icon, title, message, actions, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog ref={ref} className="popup" aria-labelledby="popup-title"
      onCancel={e => { e.preventDefault(); onClose(); }}>
      <div className="popup-icon" aria-hidden="true">{icon}</div>
      <h2 id="popup-title">{title}</h2>
      <p>{message}</p>
      <div className="popup-actions">
        {actions.map(([label, run], i) => (
          <button key={label} className={i ? "secondary-button" : "primary-button"} onClick={run}>{label}</button>
        ))}
      </div>
    </dialog>
  );
}

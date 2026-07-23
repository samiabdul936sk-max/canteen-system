import React from "react";

const STEPS = [
  { key: "placed", label: "Order Placed" },
  { key: "accepted", label: "Accepted" },
  { key: "preparing", label: "Preparing" },
  { key: "ready", label: "Ready" },
  { key: "out_for_delivery", label: "Out for Delivery" },
  { key: "delivered", label: "Delivered" },
  { key: "completed", label: "Completed" },
];

export default function OrderTracker({ status }) {
  if (status === "rejected") {
    return <div className="alert alert-error" style={{ margin: 0 }}>This order was rejected by the canteen.</div>;
  }
  const currentIndex = STEPS.findIndex((s) => s.key === status);

  return (
    <div className="tracker">
      {STEPS.map((step, i) => {
        const done = i < currentIndex;
        const current = i === currentIndex;
        return (
          <div key={step.key} className={`tracker-step ${done ? "done" : ""} ${current ? "current" : ""}`}>
            <div className="tracker-line" />
            <div className="tracker-dot">{done ? "✓" : i + 1}</div>
            <div className="tracker-label">{step.label}</div>
          </div>
        );
      })}
    </div>
  );
}

"use client";

import { useEffect, useRef } from "react";

interface ProbabilityGaugeProps {
  value: number;
  size?: number;
  label?: string;
}

export default function ProbabilityGauge({ value, size = 120, label }: ProbabilityGaugeProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const centerX = size / 2;
    const centerY = size / 2;
    const radius = size / 2 - 8;
    const startAngle = -Math.PI * 0.75;
    const endAngle = Math.PI * 0.75;
    const sweepAngle = endAngle - startAngle;

    // Background arc
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, startAngle, endAngle);
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.stroke();

    // Value arc
    const valueAngle = startAngle + (value / 100) * sweepAngle;
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, startAngle, valueAngle);

    // Color based on value
    let color = "#e74c3c";
    if (value >= 66) color = "#2ecc71";
    else if (value >= 33) color = "#f1c40f";

    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.stroke();

    // Glow
    ctx.beginPath();
    ctx.arc(centerX, centerY, radius, startAngle, valueAngle);
    ctx.strokeStyle = color.replace(")", ", 0.2)").replace("rgb", "rgba");
    ctx.lineWidth = 12;
    ctx.stroke();
  }, [value, size]);

  return (
    <div className="gauge-container" style={{ width: size, height: size }}>
      <canvas ref={canvasRef} style={{ width: size, height: size }} />
      <div className="gauge-value" style={{ color: value >= 66 ? "#2ecc71" : value >= 33 ? "#f1c40f" : "#e74c3c" }}>
        {value}%
      </div>
      {label && <div className="text-[10px] text-[var(--muted)] text-center mt-1">{label}</div>}
    </div>
  );
}

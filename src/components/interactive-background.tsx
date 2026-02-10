"use client";

import { useEffect, useRef } from "react";

interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    opacity: number;
    color: string;
    type: "dot" | "ring" | "line";
}

interface DataPoint {
    x: number;
    y: number;
    targetY: number;
    opacity: number;
}

export function InteractiveBackground() {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const animationRef = useRef<number | null>(null);
    const mouseRef = useRef({ x: 0, y: 0 });
    const particlesRef = useRef<Particle[]>([]);
    const dataPointsRef = useRef<DataPoint[]>([]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        // Set canvas size
        const resize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            initParticles();
            initDataPoints();
        };

        // Initialize floating particles
        const initParticles = () => {
            const particles: Particle[] = [];
            const colors = [
                "rgba(0, 229, 160, 0.6)",   // accent green
                "rgba(167, 139, 250, 0.5)", // purple
                "rgba(96, 165, 250, 0.5)",  // blue
                "rgba(34, 211, 238, 0.4)",  // cyan
            ];

            for (let i = 0; i < 60; i++) {
                particles.push({
                    x: Math.random() * canvas.width,
                    y: Math.random() * canvas.height,
                    vx: (Math.random() - 0.5) * 0.3,
                    vy: (Math.random() - 0.5) * 0.3,
                    size: Math.random() * 3 + 1,
                    opacity: Math.random() * 0.5 + 0.2,
                    color: colors[Math.floor(Math.random() * colors.length)],
                    type: Math.random() > 0.7 ? "ring" : Math.random() > 0.5 ? "line" : "dot",
                });
            }
            particlesRef.current = particles;
        };

        // Initialize forecast-style data points
        const initDataPoints = () => {
            const points: DataPoint[] = [];
            const numPoints = 30;
            const spacing = canvas.width / numPoints;

            for (let i = 0; i < numPoints; i++) {
                const baseY = canvas.height * 0.6;
                const variance = Math.sin(i * 0.3) * 80 + Math.random() * 40;
                points.push({
                    x: i * spacing + spacing / 2,
                    y: baseY + variance,
                    targetY: baseY + variance,
                    opacity: 0.15 + Math.random() * 0.1,
                });
            }
            dataPointsRef.current = points;
        };

        // Mouse tracking
        const handleMouseMove = (e: MouseEvent) => {
            mouseRef.current = { x: e.clientX, y: e.clientY };
        };

        // Animation loop
        const animate = () => {
            if (!ctx || !canvas) return;

            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Draw forecast line with gradient
            const dataPoints = dataPointsRef.current;
            if (dataPoints.length > 1) {
                // Draw area fill
                ctx.beginPath();
                ctx.moveTo(dataPoints[0].x, canvas.height);
                dataPoints.forEach((point, i) => {
                    if (i === 0) {
                        ctx.lineTo(point.x, point.y);
                    } else {
                        const xc = (dataPoints[i - 1].x + point.x) / 2;
                        const yc = (dataPoints[i - 1].y + point.y) / 2;
                        ctx.quadraticCurveTo(dataPoints[i - 1].x, dataPoints[i - 1].y, xc, yc);
                    }
                });
                ctx.lineTo(dataPoints[dataPoints.length - 1].x, canvas.height);
                ctx.closePath();

                const gradient = ctx.createLinearGradient(0, canvas.height * 0.3, 0, canvas.height);
                gradient.addColorStop(0, "rgba(0, 229, 160, 0.08)");
                gradient.addColorStop(1, "rgba(0, 229, 160, 0)");
                ctx.fillStyle = gradient;
                ctx.fill();

                // Draw the line itself
                ctx.beginPath();
                dataPoints.forEach((point, i) => {
                    if (i === 0) {
                        ctx.moveTo(point.x, point.y);
                    } else {
                        const xc = (dataPoints[i - 1].x + point.x) / 2;
                        const yc = (dataPoints[i - 1].y + point.y) / 2;
                        ctx.quadraticCurveTo(dataPoints[i - 1].x, dataPoints[i - 1].y, xc, yc);
                    }
                });
                ctx.strokeStyle = "rgba(0, 229, 160, 0.25)";
                ctx.lineWidth = 2;
                ctx.stroke();

                // Animate data points based on mouse
                dataPoints.forEach((point) => {
                    const dx = mouseRef.current.x - point.x;
                    const dy = mouseRef.current.y - point.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < 200) {
                        point.y += (dy * 0.02) * (1 - dist / 200);
                    }
                    // Return to target
                    point.y += (point.targetY - point.y) * 0.02;
                });
            }

            // Draw and update particles
            const particles = particlesRef.current;
            particles.forEach((particle, i) => {
                // Mouse interaction
                const dx = mouseRef.current.x - particle.x;
                const dy = mouseRef.current.y - particle.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < 150) {
                    particle.vx -= dx * 0.0002;
                    particle.vy -= dy * 0.0002;
                    particle.opacity = Math.min(0.8, particle.opacity + 0.02);
                } else {
                    particle.opacity = Math.max(0.2, particle.opacity - 0.01);
                }

                // Update position
                particle.x += particle.vx;
                particle.y += particle.vy;

                // Boundary wrapping
                if (particle.x < 0) particle.x = canvas.width;
                if (particle.x > canvas.width) particle.x = 0;
                if (particle.y < 0) particle.y = canvas.height;
                if (particle.y > canvas.height) particle.y = 0;

                // Draw particle based on type
                ctx.globalAlpha = particle.opacity;

                if (particle.type === "dot") {
                    ctx.beginPath();
                    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
                    ctx.fillStyle = particle.color;
                    ctx.fill();
                } else if (particle.type === "ring") {
                    ctx.beginPath();
                    ctx.arc(particle.x, particle.y, particle.size * 2, 0, Math.PI * 2);
                    ctx.strokeStyle = particle.color;
                    ctx.lineWidth = 1;
                    ctx.stroke();
                } else {
                    // Line segment
                    ctx.beginPath();
                    ctx.moveTo(particle.x - particle.size * 3, particle.y);
                    ctx.lineTo(particle.x + particle.size * 3, particle.y);
                    ctx.strokeStyle = particle.color;
                    ctx.lineWidth = 1;
                    ctx.stroke();
                }

                ctx.globalAlpha = 1;

                // Draw connections between nearby particles
                for (let j = i + 1; j < particles.length; j++) {
                    const other = particles[j];
                    const dx2 = particle.x - other.x;
                    const dy2 = particle.y - other.y;
                    const dist2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);

                    if (dist2 < 120) {
                        ctx.beginPath();
                        ctx.moveTo(particle.x, particle.y);
                        ctx.lineTo(other.x, other.y);
                        ctx.strokeStyle = `rgba(0, 229, 160, ${0.1 * (1 - dist2 / 120)})`;
                        ctx.lineWidth = 0.5;
                        ctx.stroke();
                    }
                }
            });

            animationRef.current = requestAnimationFrame(animate);
        };

        resize();
        window.addEventListener("resize", resize);
        window.addEventListener("mousemove", handleMouseMove);
        animate();

        return () => {
            window.removeEventListener("resize", resize);
            window.removeEventListener("mousemove", handleMouseMove);
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current);
            }
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            className="pointer-events-none fixed inset-0 z-0"
            style={{
                mixBlendMode: "screen",
                opacity: 0.7,
            }}
        />
    );
}

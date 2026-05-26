/**
 * FuelInjector.com - Three.js Vehicle Visualization
 * Optimized: capped pixel ratio, delta-time animation, reduced geometry, visibility-gated render.
 */

window.FuelInjectorVisual = (function() {
    let scene, camera, renderer, car;
    let wheels = [];
    let particles, engineCore, thermalHalo, suspensionNodes = [], fuelFlow;
    let targetRotationY = 0, targetRotationX = 0;
    let pointerDown = false, lastPointer = { x: 0, y: 0 };
    let running = false, visible = true;
    let telemetry = null, prediction = null;
    let lastTime = 0;
    let rafId = 0;

    function start() {
        const canvas = document.getElementById("vehicle-canvas");
        if (!canvas || !window.THREE || running) return;
        running = true;

        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
        camera.position.set(4.5, 2.8, 6);
        camera.lookAt(0, 0.35, 0);

        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
        // Cap at 1.5x — beyond that is pure GPU waste on high-DPI screens
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setClearColor(0x000000, 0);

        const ambient = new THREE.AmbientLight(0x7a8a9a, 1.4);
        const key = new THREE.DirectionalLight(0x00d4ff, 2.2);
        key.position.set(5, 6, 4);
        const rim = new THREE.PointLight(0xff2f5f, 2.2, 12);
        rim.position.set(-4, 2, -3);
        scene.add(ambient, key, rim);

        buildCar();
        buildGrid();
        buildExhaust();
        buildTwinOverlays();
        bindInteraction(canvas);
        resize();
        window.addEventListener("resize", resize, { passive: true });
        document.addEventListener("visibilitychange", () => {
            visible = document.visibilityState !== "hidden";
            if (visible) lastTime = performance.now();
        });
        animate(performance.now());
    }

    function buildCar() {
        car = new THREE.Group();
        const paint = new THREE.MeshStandardMaterial({ color: 0x0b1118, metalness: 0.88, roughness: 0.2, emissive: 0x00121a });
        const glass = new THREE.MeshStandardMaterial({ color: 0x061f30, metalness: 0.2, roughness: 0.08, emissive: 0x002b3a, transparent: true, opacity: 0.78 });
        const neon  = new THREE.MeshStandardMaterial({ color: 0x00d4ff, emissive: 0x00d4ff, emissiveIntensity: 1.4 });
        const tire  = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.62 });

        const body  = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.62, 1.42), paint);
        body.position.y = 0.62;
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.58, 1.12), glass);
        cabin.position.set(-0.18, 1.08, 0);
        cabin.rotation.z = -0.03;
        const hoodLight = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.035, 0.04), neon);
        hoodLight.position.set(0.18, 0.98, -0.73);
        const rearLight = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 0.05),
            new THREE.MeshStandardMaterial({ color: 0xff2f5f, emissive: 0xff2f5f, emissiveIntensity: 1.5 }));
        rearLight.position.set(-1.8, 0.72, 0.73);
        engineCore = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.2, 0.72),
            new THREE.MeshStandardMaterial({ color: 0xff2f5f, emissive: 0xff2f5f, emissiveIntensity: 0.8, transparent: true, opacity: 0.72 }));
        engineCore.position.set(1.0, 0.94, 0);

        car.add(body, cabin, hoodLight, rearLight, engineCore);

        [[-1.18, 0.3, -0.78], [1.18, 0.3, -0.78], [-1.18, 0.3, 0.78], [1.18, 0.3, 0.78]].forEach(pos => {
            // Reduced segments: 28 instead of 40
            const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 28), tire);
            wheel.rotation.x = Math.PI / 2;
            wheel.position.set(pos[0], pos[1], pos[2]);
            wheels.push(wheel);
            car.add(wheel);
        });

        scene.add(car);
    }

    function buildGrid() {
        const grid = new THREE.GridHelper(9, 16, 0x00d4ff, 0x1f2937);
        grid.material.transparent = true;
        grid.material.opacity = 0.28;
        scene.add(grid);
    }

    function buildExhaust() {
        // Reduced from 30 to 18 particles
        const count = 18;
        const geometry = new THREE.BufferGeometry();
        const positions = new Float32Array(count * 3);
        for (let i = 0; i < count * 3; i += 3) {
            positions[i]     = -1.9 - Math.random() * 1.4;
            positions[i + 1] = 0.45 + Math.random() * 0.5;
            positions[i + 2] = 0.45 + Math.random() * 0.24;
        }
        geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        particles = new THREE.Points(geometry,
            new THREE.PointsMaterial({ color: 0x8aa4b8, size: 0.038, transparent: true, opacity: 0.38 }));
        scene.add(particles);
    }

    function buildTwinOverlays() {
        // Reduced torus segments for performance
        thermalHalo = new THREE.Mesh(
            new THREE.TorusGeometry(1.25, 0.018, 6, 64),
            new THREE.MeshBasicMaterial({ color: 0xff2f5f, transparent: true, opacity: 0.16 })
        );
        thermalHalo.position.set(0.8, 0.92, 0);
        thermalHalo.rotation.x = Math.PI / 2;
        car.add(thermalHalo);

        fuelFlow = new THREE.Mesh(
            new THREE.TorusGeometry(0.72, 0.012, 6, 56),
            new THREE.MeshBasicMaterial({ color: 0x32f58b, transparent: true, opacity: 0.48 })
        );
        fuelFlow.position.set(0.15, 0.82, 0);
        fuelFlow.rotation.y = Math.PI / 2;
        car.add(fuelFlow);

        [[-1.18, 0.66, -0.78], [1.18, 0.66, -0.78], [-1.18, 0.66, 0.78], [1.18, 0.66, 0.78]].forEach(pos => {
            const node = new THREE.Mesh(
                new THREE.SphereGeometry(0.06, 10, 10),
                new THREE.MeshBasicMaterial({ color: 0x00d4ff, transparent: true, opacity: 0.86 })
            );
            node.position.set(pos[0], pos[1], pos[2]);
            suspensionNodes.push(node);
            car.add(node);
        });
    }

    function animate(now) {
        rafId = requestAnimationFrame(animate);
        if (!visible || !renderer || !scene || !camera) return;

        const dt = Math.min((now - lastTime) / 16.67, 3); // delta normalized to 60fps, capped at 3x
        lastTime = now;

        const boost = Number(telemetry?.boost || 0.7);
        const rpm   = Number(telemetry?.rpm   || 3800);
        const t     = now * 0.001;

        targetRotationY += (0.004 + boost * 0.001) * dt;
        car.rotation.y  += (targetRotationY - car.rotation.y) * 0.08 * dt;
        car.rotation.x  += (targetRotationX - car.rotation.x) * 0.08 * dt;
        car.position.y   = Math.sin(t * 2) * 0.024;

        const wheelDelta = (rpm / 90000) * dt;
        wheels.forEach(w => { w.rotation.z -= wheelDelta; });

        if (engineCore) {
            const thermal = Number(prediction?.thermalLoad || 35) / 100;
            engineCore.scale.setScalar(1 + Math.sin(t * 9) * 0.032 + thermal * 0.11);
            engineCore.material.emissiveIntensity = 0.42 + thermal * 1.7;
        }
        if (thermalHalo) {
            thermalHalo.rotation.z += (0.01 + Number(prediction?.stressIndex || 30) / 8000) * dt;
            thermalHalo.material.opacity = 0.07 + Number(prediction?.thermalLoad || 30) / 240;
        }
        if (fuelFlow) {
            fuelFlow.rotation.x += (0.016 + Math.max(0, 80 - Number(prediction?.injectorInefficiency || 20)) / 9000) * dt;
            fuelFlow.material.opacity = 0.16 + Math.max(0, 100 - Number(prediction?.injectorInefficiency || 20)) / 190;
        }
        suspensionNodes.forEach((node, i) => {
            node.position.y = 0.66 + Math.sin(t * 6 + i) * (0.014 + Number(prediction?.driveAggression || 40) / 4800);
        });
        if (particles) {
            particles.rotation.y += 0.002 * dt;
            particles.material.opacity = 0.18 + Math.min(0.32, boost * 0.2);
        }

        renderer.render(scene, camera);
    }

    function updateTelemetry(nextTelemetry, status) {
        telemetry = nextTelemetry || telemetry;
        const context = window.JBAdvancedMemory?.generateContext?.();
        prediction = context ? window.FuelTelemetryIntelligence?.predictDiagnostics?.(context) : prediction;
        if (!car || !window.THREE) return;
        const color = status?.status === "SERVICE" ? 0xff3b4f : status?.status === "WATCH" ? 0xffb000 : 0x00d4ff;
        car.children.forEach(child => {
            if (child.material?.emissive && child.geometry?.type === "BoxGeometry") {
                child.material.emissive.setHex(color);
            }
        });
    }

    function bindInteraction(canvas) {
        canvas.addEventListener("pointerdown", event => {
            pointerDown = true;
            lastPointer = { x: event.clientX, y: event.clientY };
            canvas.setPointerCapture?.(event.pointerId);
        });
        canvas.addEventListener("pointermove", event => {
            if (!pointerDown) return;
            const dx = event.clientX - lastPointer.x;
            const dy = event.clientY - lastPointer.y;
            targetRotationY += dx * 0.01;
            targetRotationX = clamp(targetRotationX + dy * 0.006, -0.35, 0.22);
            lastPointer = { x: event.clientX, y: event.clientY };
        });
        ["pointerup", "pointercancel", "pointerleave"].forEach(type => {
            canvas.addEventListener(type, () => { pointerDown = false; });
        });
        canvas.addEventListener("dblclick", () => {
            targetRotationX = 0;
            targetRotationY += Math.PI / 2;
            window.JBUIController?.appendCognitionStage?.("Digital twin inspection orbit recalibrated.");
        });
    }

    function resize() {
        const canvas = document.getElementById("vehicle-canvas");
        if (!canvas || !renderer || !camera) return;
        const rect = canvas.parentElement.getBoundingClientRect();
        const width  = Math.max(320, rect.width);
        const height = Math.max(220, rect.height);
        renderer.setSize(width, height, false);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
    }

    function clamp(v, min, max) { return Math.min(max, Math.max(min, Number(v) || 0)); }

    return { start, resize, updateTelemetry };
})();

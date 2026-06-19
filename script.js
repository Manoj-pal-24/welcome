// Register GSAP plugins
gsap.registerPlugin(ScrollTrigger);

document.addEventListener("DOMContentLoaded", () => {
    initStarsBackground();
    // initThreeJSGlobe(); // Disabled to use Video Background
    initAnimations();
    initCountdown();
    initAudio();
    initGiftBox();
});

/* ================================
   1. Interactive Starry Background
   ================================ */
function initStarsBackground() {
    const canvas = document.getElementById("bg-canvas");
    const ctx = canvas.getContext("2d");
    let width, height, stars = [];

    function resize() {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    }
    window.addEventListener("resize", resize);
    resize();

    for (let i = 0; i < 200; i++) {
        stars.push({
            x: Math.random() * width,
            y: Math.random() * height,
            radius: Math.random() * 1.5,
            alpha: Math.random(),
            dimming: Math.random() > 0.5,
            speedX: (Math.random() - 0.5) * 0.1,
            speedY: (Math.random() - 0.5) * 0.1
        });
    }

    function draw() {
        ctx.clearRect(0, 0, width, height);
        ctx.fillStyle = "#ffffff";
        stars.forEach(star => {
            // Twinkle logic
            if (star.dimming) {
                star.alpha -= 0.005;
                if (star.alpha <= 0) star.dimming = false;
            } else {
                star.alpha += 0.005;
                if (star.alpha >= 1) star.dimming = true;
            }
            
            // Movement logic
            star.x += star.speedX;
            star.y += star.speedY;

            if (star.x < 0) star.x = width;
            if (star.x > width) star.x = 0;
            if (star.y < 0) star.y = height;
            if (star.y > height) star.y = 0;

            ctx.globalAlpha = star.alpha;
            ctx.beginPath();
            ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
            ctx.fill();
        });
        requestAnimationFrame(draw);
    }
    draw();
}

/* ================================
   2. Three.js Globe setup
   ================================ */
function initThreeJSGlobe() {
    const container = document.getElementById('globe-container');
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    
    renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(renderer.domElement);

    // Create beautiful realistic earth
    const geometry = new THREE.SphereGeometry(15, 64, 64);
    const textureLoader = new THREE.TextureLoader();
    const earthTexture = textureLoader.load('https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg');
    const cloudTexture = textureLoader.load('https://raw.githubusercontent.com/mrdoob/three.js/master/examples/textures/planets/earth_clouds_1024.png');
    
    const material = new THREE.MeshStandardMaterial({ 
        map: earthTexture,
        roughness: 0.6,
        metalness: 0.1
    });
    const globe = new THREE.Mesh(geometry, material);

    // Add Clouds
    const cloudMat = new THREE.MeshStandardMaterial({
        map: cloudTexture,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    const clouds = new THREE.Mesh(new THREE.SphereGeometry(15.2, 64, 64), cloudMat);
    scene.add(clouds);

    // Tilt earth
    globe.rotation.z = 23.5 * Math.PI / 180;
    clouds.rotation.z = 23.5 * Math.PI / 180;
    scene.add(globe);

    // Add lighting for the earth
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.4);
    scene.add(ambientLight);
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(100, 50, 50);
    scene.add(dirLight);

    // Add points/particles to globe
    const pointGeometry = new THREE.BufferGeometry();
    const pointCount = 2000;
    const positions = new Float32Array(pointCount * 3);
    for(let i=0; i<pointCount*3; i+=3) {
        // distribute over sphere
        const phi = Math.acos( -1 + ( 2 * i ) / (pointCount * 3) );
        const theta = Math.sqrt( pointCount * 3 * Math.PI ) * phi;
        positions[i] = 15.2 * Math.cos(theta) * Math.sin(phi);
        positions[i+1] = 15.2 * Math.sin(theta) * Math.sin(phi);
        positions[i+2] = 15.2 * Math.cos(phi);
    }
    pointGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const pointMaterial = new THREE.PointsMaterial({
        color: 0xe2b714,
        size: 0.1,
        transparent: true,
        opacity: 0.8
    });
    const pointsGlobe = new THREE.Points(pointGeometry, pointMaterial);
    scene.add(pointsGlobe);

    // Add curved flight path line (fake logic for visual: UK to IND curve)
    const curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-8, 8, 10), // Approx UK location on rotation
        new THREE.Vector3(0, 15, 12),  // Arc height
        new THREE.Vector3(8, 2, 12)    // Approx IND location
    );
    const pathGeometry = new THREE.TubeGeometry(curve, 20, 0.05, 8, false);
    const pathMaterial = new THREE.MeshBasicMaterial({ color: 0xff3366, transparent: true, opacity: 0 });
    const flightPath = new THREE.Mesh(pathGeometry, pathMaterial);
    
    // Create animated Plane
    const planeGeometry = new THREE.ConeGeometry(0.5, 1.5, 8);
    planeGeometry.rotateX(Math.PI / 2);
    const planeMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const planeMesh = new THREE.Mesh(planeGeometry, planeMaterial);
    
    const flightGroup = new THREE.Group();
    flightGroup.add(flightPath);
    flightGroup.add(planeMesh);
    scene.add(flightGroup);

    camera.position.z = 40;

    let flightData = { t: 0 };
    gsap.to(pathMaterial, { opacity: 0.8, duration: 4, delay: 5 });
    gsap.to(flightData, {
        t: 1,
        duration: 8,
        delay: 5,
        ease: "power2.inOut",
        onUpdate: () => {
            const pt = curve.getPoint(flightData.t);
            planeMesh.position.copy(pt);
            if (flightData.t < 0.99) {
                const nextPt = curve.getPoint(flightData.t + 0.01);
                planeMesh.lookAt(nextPt);
            }
        }
    });

    // Animation Loop
    function animate() {
        requestAnimationFrame(animate);
        globe.rotation.y += 0.001;
        clouds.rotation.y += 0.0015;
        pointsGlobe.rotation.y += 0.001;
        flightGroup.rotation.y += 0.001;
        renderer.render(scene, camera);
    }
    animate();

    // Handle Resize
    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });
}

/* ================================
   3. GSAP Animations & ScrollTriggers
   ================================ */
function initAnimations() {
    // Opening Text Sequence
    const tl = gsap.timeline();
    tl.to("#text-1", { opacity: 1, y: -20, duration: 2, ease: "power2.out" })
      .to("#text-1", { opacity: 0, y: -40, duration: 2, delay: 1 })
      .to("#text-2", { opacity: 1, y: -20, duration: 2, ease: "power2.out" })
      .to("#text-2", { opacity: 0, y: -40, duration: 2, delay: 1 })
      .to("#text-3", { opacity: 1, y: -20, duration: 2, ease: "power2.out", scale: 1.2 });

    // Boarding Pass Reveal
    gsap.to("#boarding-ticket", {
        scrollTrigger: {
            trigger: "#boarding-pass-scene",
            start: "top center",
            end: "bottom center",
            scrub: 1
        },
        y: 0,
        opacity: 1,
        rotation: 360,
        ease: "power3.out"
    });

    // Memory Tunnel Parallax Effect
    const cards = gsap.utils.toArray('.memory-card');
    cards.forEach((card, i) => {
        gsap.set(card, { 
            z: -1000 * (i + 1), 
            scale: 0.5 
        });
        
        gsap.to(card, {
            scrollTrigger: {
                trigger: "#memory-tunnel",
                start: "top top",
                end: "+=3000",
                scrub: 1,
            },
            z: 200,
            scale: 1.5,
            opacity: 1,
            ease: "none",
            stagger: 0.5
        });
    });



    // Final Celebration Sequence
    const finalTl = gsap.timeline({
        scrollTrigger: { trigger: "#final-scene", start: "top center" }
    });
    const finalNotes = gsap.utils.toArray(".final-note");
    finalNotes.forEach((note, i) => {
        finalTl.to(note, { opacity: 1, scale: 1.1, duration: 2 })
               .to(note, { opacity: 0, scale: 1.2, duration: 1.5, delay: 1 });
    });
    // Keep last one visible
    finalTl.to(finalNotes[2], { opacity: 1, scale: 1, duration: 2 });
}

/* ================================
   4. 10-Second 3D Countdown & Reveal Logic
   ================================ */
function initCountdown() {
    const timerEl = document.getElementById('timer-3d');
    const revealContainer = document.getElementById('video-reveal-container');
    const subTxt = document.getElementById('cinematic-sub');
    let started = false;
    
    // Trigger countdown when scrolled into view
    ScrollTrigger.create({
        trigger: "#countdown-3d-scene",
        start: "top center",
        onEnter: () => {
            if(started) return;
            started = true;
            let timeLeft = 10;
            timerEl.innerText = timeLeft;
            
            const interval = setInterval(() => {
                timeLeft--;
                if(timeLeft > 0) {
                    timerEl.innerText = timeLeft;
                    gsap.fromTo(timerEl, { scale: 1.5, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: "back.out(2)" });
                } else {
                    clearInterval(interval);
                    timerEl.style.display = "none";
                    revealContainer.classList.remove("hidden");
                    
                    // "Cinematic 3D Video" Reveal
                    const tl = gsap.timeline();
                    tl.fromTo(".cinematic-3d-wrapper", 
                        { scale: 0, rotationX: 80, rotationY: -30, z: -1000, opacity: 0 },
                        { scale: 1, rotationX: 0, rotationY: 0, z: 0, opacity: 1, duration: 2.5, ease: "power3.out" }
                    )
                    .to(".layer-top", { z: 60, duration: 1.5, yoyo: true, repeat: -1, ease: "power1.inOut" }, "-=1")
                    .to(subTxt, { opacity: 1, y: -20, duration: 1 }, "-=1");
                }
            }, 1000);
        }
    });
}

/* ================================
   5. Audio Management
   ================================ */
function initAudio() {
    const audio = document.getElementById("bg-music");
    let isPlaying = false;

    function playAudio() {
        if (!isPlaying) {
            audio.play()
                .then(() => {
                    isPlaying = true;
                    removeInteractionListeners();
                })
                .catch(e => {
                    console.log("Autoplay blocked. User interaction required to play audio.", e);
                });
        }
    }

    // Try playing immediately
    playAudio();

    // Listen for user interaction if autoplay was blocked
    const interactionEvents = ["click", "scroll", "touchstart", "keydown", "mousemove"];
    
    function handleInteraction() {
        playAudio();
    }

    interactionEvents.forEach(event => {
        window.addEventListener(event, handleInteraction, { passive: true });
    });

    function removeInteractionListeners() {
        interactionEvents.forEach(event => {
            window.removeEventListener(event, handleInteraction);
        });
    }
}

/* ================================
   6. Gift Box Interaction
   ================================ */
function initGiftBox() {
    const container = document.getElementById("gift-box-3d-container");
    const cube = document.getElementById("gift-cube");
    const content = document.getElementById("gift-content");
    const hint = document.getElementById("gift-hint");
    let clicks = 0;

    container.addEventListener("click", () => {
        const photoContainer = document.getElementById("gift-photo-container");
        const photoImg = document.getElementById("gift-photo-img");
        const photoCaption = document.getElementById("gift-photo-caption");

        if (clicks === 0) {
            cube.classList.add("layer-1"); // Lid pops up
            createMolecularParticles();
            hint.innerText = "Wow... Keep Opening!";
            gsap.fromTo(hint, { scale: 1.5, opacity: 0}, {scale: 1, opacity: 1, duration: 0.5});

            // Show Photo 1
            photoContainer.classList.remove("hidden");
            gsap.fromTo(photoContainer, 
                { opacity: 0, scale: 0.5, y: -50, rotation: -10 },
                { opacity: 1, scale: 1, y: 0, rotation: -3, duration: 0.8, ease: "back.out(1.5)" }
            );
        } else if (clicks === 1) {
            cube.classList.add("layer-2"); // Front/Back fall
            createMolecularParticles();

            // Transition to Photo 2
            gsap.to(photoContainer, {
                opacity: 0, scale: 0.8, rotation: 5, duration: 0.3, onComplete: () => {
                    photoImg.src = "assets/images/photo2.png";
                    photoCaption.innerText = "Filled with smiles and laughter...";
                    gsap.fromTo(photoContainer,
                        { opacity: 0, scale: 0.8, y: -20, rotation: 5 },
                        { opacity: 1, scale: 1, y: 0, rotation: 3, duration: 0.5, ease: "back.out(1.2)" }
                    );
                }
            });
        } else if (clicks === 2) {
            cube.classList.add("layer-3"); // Sides fall, orb pulses
            createMolecularParticles();
            hint.innerText = "Almost...";
            gsap.fromTo(hint, { scale: 1.5, opacity: 0}, {scale: 1, opacity: 1, duration: 0.5});

            // Transition to Photo 3
            gsap.to(photoContainer, {
                opacity: 0, scale: 0.8, rotation: -5, duration: 0.3, onComplete: () => {
                    photoImg.src = "assets/images/photo3.png";
                    photoCaption.innerText = "Through every season, warm or cold...";
                    gsap.fromTo(photoContainer,
                        { opacity: 0, scale: 0.8, y: 20, rotation: -5 },
                        { opacity: 1, scale: 1, y: 0, rotation: -2, duration: 0.5, ease: "back.out(1.2)" }
                    );
                }
            });
        } else if (clicks === 3) {
            cube.classList.add("layer-4"); // Explosion Flash
            hint.style.display = "none";

            // Transition to Photo 4
            gsap.to(photoContainer, {
                opacity: 0, scale: 0.8, rotation: 8, duration: 0.3, onComplete: () => {
                    photoImg.src = "assets/images/photo4.png";
                    photoCaption.innerText = "To the warmth of family...";
                    gsap.fromTo(photoContainer,
                        { opacity: 0, scale: 0.8, y: -20, rotation: 8 },
                        { opacity: 1, scale: 1, y: 0, rotation: 4, duration: 0.5, ease: "back.out(1.2)" }
                    );
                }
            });

            // Delay the final message reveal to allow viewing the 4th photo
            setTimeout(() => {
                // Fade out the polaroid photo
                gsap.to(photoContainer, {
                    opacity: 0,
                    scale: 0.5,
                    duration: 0.8,
                    ease: "power2.in",
                    onComplete: () => {
                        photoContainer.classList.add("hidden");
                    }
                });

                container.style.display = "none";
                content.classList.remove("hidden");
                // Animate card like Image 1
                gsap.to(".welcome-card", { scale: 1, opacity: 1, duration: 1, ease: "back.out(1.5)" });
                
                const msg1 = "\"No matter where life takes you, you'll always have a home here.\"";
                const msg2 = "Welcome Back ❤️";
                typeWriter(document.getElementById("msg-1"), msg1, 50, () => {
                    typeWriter(document.getElementById("msg-2"), msg2, 100, () => {
                        createConfetti();
                    });
                });
            }, 3500); // 3.5 seconds delay
        }
        clicks++;
    });

    function typeWriter(element, text, speed, callback) {
        element.innerHTML = "";
        let i = 0;
        function type() {
            if (i < text.length) {
                element.innerHTML += text.charAt(i);
                i++;
                setTimeout(type, speed);
            } else if(callback) {
                callback();
            }
        }
        type();
    }
}

function createMolecularParticles() {
    const container = document.getElementById("confetti-container");
    const colors = ["#00ffff", "#ff3366", "#e2b714", "#ffffff"];
    for (let i=0; i<20; i++) {
        const particle = document.createElement("div");
        particle.innerHTML = ["⚛", "●", "○", "✧"][Math.floor(Math.random()*4)];
        particle.style.position = "absolute";
        particle.style.left = "50%";
        particle.style.top = "50%";
        particle.style.color = colors[Math.floor(Math.random()*colors.length)];
        particle.style.fontSize = (Math.random() * 30 + 10) + "px";
        particle.style.pointerEvents = "none";
        particle.style.transform = "translate(-50%, -50%)";
        container.appendChild(particle);

        gsap.to(particle, {
            x: (Math.random() - 0.5) * 600,
            y: (Math.random() - 0.5) * 600,
            rotation: Math.random() * 360,
            opacity: 0,
            duration: 1.5 + Math.random(),
            ease: "power2.out",
            onComplete: () => particle.remove()
        });
    }
}

function createConfetti() {
    const container = document.getElementById("confetti-container");
    container.style.position = "absolute";
    container.style.width = "100%";
    container.style.height = "100%";
    container.style.top = "0";
    container.style.left = "0";
    container.style.pointerEvents = "none";

    for(let i=0; i<100; i++) {
        const conf = document.createElement("div");
        conf.style.position = "absolute";
        conf.style.width = "10px";
        conf.style.height = (Math.random() * 20 + 5) + "px";
        conf.style.backgroundColor = ["#ff3366", "#e2b714", "#ffffff", "#00ffff"][Math.floor(Math.random()*4)];
        conf.style.left = Math.random() * 100 + "%";
        conf.style.top = "-10%";
        container.appendChild(conf);

        gsap.to(conf, {
            y: window.innerHeight + 100,
            x: "+=" + (Math.random() * 200 - 100),
            rotation: Math.random() * 360,
            duration: Math.random() * 2 + 2,
            ease: "power1.out",
            delay: Math.random() * 0.5
        });
    }
}
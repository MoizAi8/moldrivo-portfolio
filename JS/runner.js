(() => {
  "use strict";

  const runner = document.getElementById("hero-runner");
  if (!runner) return;

  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const strideDuration = 730;
  const turn = 2 * Math.PI;
  const ground = 300;
  const yaw = 0.43;
  const thigh = 76;
  const shin = 74;

  // Phase, depth, height and pitch through contact, toe-off and recovery.
  const footPath = [
    [0, 54, 297, -0.16],
    [0.12, 16, 297, -0.02],
    [0.27, -41, 297, 0.25],
    [0.35, -66, 288, 0.64],
    [0.48, -70, 249, 0.53],
    [0.64, -24, 225, 0.06],
    [0.81, 35, 252, -0.31],
    [0.93, 58, 281, -0.32],
  ];

  function sampleFoot(phase) {
    const count = footPath.length;
    const index = footPath.findLastIndex(([time]) => time <= phase);
    const a = footPath[index];
    const b = footPath[(index + 1) % count];
    const c = footPath[(index + 2) % count];
    const prev = footPath[(index + count - 1) % count];
    const end = b[0] + (index === count - 1 ? 1 : 0);
    const previousTime = prev[0] - (index === 0 ? 1 : 0);
    const nextTime = c[0] + (index + 2 >= count ? 1 : 0);
    const interval = end - a[0];
    const t = (phase - a[0]) / interval;
    const t2 = t * t;
    const t3 = t2 * t;

    // Match velocities on both sides of each keyframe for a seamless loop.
    const value = (axis) => {
      const startTangent = (b[axis] - prev[axis]) / (end - previousTime) * interval;
      const endTangent = (c[axis] - a[axis]) / (nextTime - a[0]) * interval;
      return (2 * t3 - 3 * t2 + 1) * a[axis] + (t3 - 2 * t2 + t) * startTangent
        + (-2 * t3 + 3 * t2) * b[axis] + (t3 - t2) * endTangent;
    };
    return { z: value(1), y: Math.min(297, value(2)), pitch: value(3) };
  }

  function project({ x, y, z }) {
    const depth = 1 + z * 0.001;
    return [
      194 + (x * Math.cos(yaw) + z * Math.sin(yaw)) * depth,
      y + z * 0.025,
    ];
  }

  const setJoint = (joint, [x, y]) => {
    joint.setAttribute("cx", x.toFixed(1));
    joint.setAttribute("cy", y.toFixed(1));
  };
  const coordinates = (point) => point.map((value) => value.toFixed(1)).join(",");
  const limbs = Object.fromEntries([...runner.querySelectorAll("[data-limb]")].map((limb) => [
    limb.dataset.limb,
    { bone: limb.querySelector("polyline"), joints: [...limb.querySelectorAll("circle")] },
  ]));
  const torso = runner.querySelector("[data-torso]");
  const headJoint = runner.querySelector("[data-head]");
  const neckJoint = runner.querySelector("[data-neck]");
  const pelvisJoint = runner.querySelector("[data-pelvis]");
  const shadow = runner.querySelector(".runner-ground");

  function drawLimb(name, ...joints) {
    const points = joints.map(project);
    const { bone, joints: markers } = limbs[name];
    bone.setAttribute("points", points.map(coordinates).join(" "));
    markers.forEach((marker, index) => setJoint(marker, points[index]));
  }

  function drawLeg(name, side, hip, phase) {
    const foot = sampleFoot(phase);
    const dy = foot.y - hip.y;
    const dz = foot.z - hip.z;
    const reach = Math.hypot(dy, dz);
    const distance = Math.min(reach, thigh + shin - 0.3);
    const along = (thigh * thigh - shin * shin + distance * distance) / (2 * distance);
    const bend = Math.sqrt(Math.max(0, thigh * thigh - along * along));
    // Solve the two-bone leg toward the ankle, bending the knee forward.
    const knee = {
      x: hip.x + side * 3,
      y: hip.y + (dy * along - dz * bend) / reach,
      z: hip.z + (dz * along + dy * bend) / reach,
    };
    const ankle = {
      x: hip.x + side * 5,
      y: hip.y + dy * distance / reach,
      z: hip.z + dz * distance / reach,
    };
    const toe = {
      x: ankle.x + side * 9,
      y: Math.min(ground, ankle.y + 18 * Math.sin(foot.pitch)),
      z: ankle.z + 18 * Math.cos(foot.pitch),
    };
    drawLimb(name, hip, knee, ankle, toe);
  }

  function drawArm(name, side, shoulder, phase) {
    const swing = Math.cos(turn * (phase + 0.03));
    const rotation = -0.24 - swing * 0.86;
    const elbow = {
      x: shoulder.x + side * (7 + Math.abs(swing) * 11),
      y: shoulder.y + Math.cos(rotation) * 37,
      z: shoulder.z + Math.sin(rotation) * 37,
    };
    const forearm = rotation + 1.66 + 0.22 * swing;
    const wrist = {
      x: elbow.x - side * 9,
      y: elbow.y + Math.cos(forearm) * 34,
      z: elbow.z + Math.sin(forearm) * 34,
    };
    drawLimb(name, shoulder, elbow, wrist);
  }

  function draw(phase) {
    const shift = 3 * Math.sin(turn * phase);
    const bounce = 4.6 * Math.cos(2 * turn * (phase - 0.12));
    const twist = 8 * Math.cos(turn * phase);
    const pelvis = { x: shift, y: 159 + bounce, z: -6 };
    const neck = { x: shift * 0.5, y: 54 + bounce * 0.7, z: 9 };
    const head = { x: neck.x, y: neck.y - 28, z: 11 };
    const hips = [-1, 1].map((side) => ({ x: pelvis.x + side * 11, y: pelvis.y, z: pelvis.z - side * twist * 0.32 }));
    const shoulders = [-1, 1].map((side) => ({ x: neck.x + side * 22, y: neck.y + 13 + side * shift * 0.4, z: neck.z + side * twist }));

    drawArm("far-arm", -1, shoulders[0], (phase + 0.5) % 1);
    drawArm("near-arm", 1, shoulders[1], phase);
    drawLeg("far-leg", -1, hips[0], (phase + 0.5) % 1);
    drawLeg("near-leg", 1, hips[1], phase);

    const [headPoint, neckPoint, pelvisPoint] = [head, neck, pelvis].map(project);
    torso.setAttribute("d", [
      [project(shoulders[0]), neckPoint, project(shoulders[1])],
      [headPoint, neckPoint, pelvisPoint],
      hips.map(project),
    ].map((line) => "M" + line.map(coordinates).join("L")).join(" "));
    setJoint(headJoint, headPoint);
    setJoint(neckJoint, neckPoint);
    setJoint(pelvisJoint, pelvisPoint);
    shadow.setAttribute("rx", (40 + bounce).toFixed(1));
  }

  let visible = false;
  let frame = 0;
  let lastTime = null;
  let phase = 0.08;

  function tick(time) {
    if (lastTime !== null) phase = (phase + Math.min(50, time - lastTime) / strideDuration) % 1;
    lastTime = time;
    draw(phase);
    frame = requestAnimationFrame(tick);
  }

  function syncMotion() {
    if (visible && !document.hidden && !reducedMotion.matches) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = null;
    }
  }

  draw(phase);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncMotion();
  });
  observer.observe(runner);
  reducedMotion.addEventListener("change", syncMotion);
  document.addEventListener("visibilitychange", syncMotion);
})();

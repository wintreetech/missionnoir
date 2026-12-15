import { Color, IcosahedronGeometry, LineBasicMaterial, LineSegments, PerspectiveCamera, Scene, WebGLRenderer, WireframeGeometry } from "three";

export function mountRadar(parent: HTMLElement) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const renderer = new WebGLRenderer({ alpha: true, antialias: false, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
  const scene = new Scene();
  const camera = new PerspectiveCamera(45, 1, 0.1, 10);
  camera.position.z = 4;
  const surface = new IcosahedronGeometry(1, 2);
  const wire = new WireframeGeometry(surface);
  const material = new LineBasicMaterial({ color: new Color("#16f2c2"), transparent: true, opacity: 0.3 });
  const globe = new LineSegments(wire, material);
  scene.add(globe);
  parent.append(renderer.domElement);
  const resize = new ResizeObserver(() => {
    const { width, height } = parent.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  });
  resize.observe(parent);

  const visibility = new IntersectionObserver(([entry]) => {
    renderer.setAnimationLoop(entry.isIntersecting && !reducedMotion.matches && document.body.dataset.reducedMotion !== "true" ? time => {
      globe.rotation.y = time / 10000;
      globe.rotation.x = 0.24;
      renderer.render(scene, camera);
    } : null);
  });
  visibility.observe(parent);
  return () => {
    visibility.disconnect();
    resize.disconnect();
    renderer.setAnimationLoop(null);
    wire.dispose();
    surface.dispose();
    material.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  };
}

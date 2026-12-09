const rand = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * A finished task breaks into low-poly shards that scatter, then get pulled into
 * the object. `onLand` fires once, when the first shard arrives.
 */
export function flyShards(
  row: HTMLElement,
  checkbox: HTMLElement,
  target: { x: number; y: number },
  onLand: () => void,
  /** How many shards: a heavier task breaks into more. */
  count = 9,
) {
  const box = checkbox.getBoundingClientRect();
  const span = Math.min(row.getBoundingClientRect().width - 70, 230);
  const COUNT = count;
  let landed = false;

  for (let i = 0; i < COUNT; i++) {
    const shard = document.createElement("div");
    const face = document.createElement("div");
    shard.className = "shard";
    const size = rand(7, 14);
    face.style.width = face.style.height = `${size}px`;
    // A random triangle, like a face knocked off a mesh.
    face.style.clipPath = `polygon(${rand(0, 45)}% 0%, 100% ${rand(25, 100)}%, ${rand(0, 40)}% 100%)`;
    shard.appendChild(face);
    document.body.appendChild(shard);

    // Start along the task's text, burst up and out, then accelerate into the object.
    const x0 = box.left + box.width / 2 + (i / (COUNT - 1)) * span * rand(0.7, 1);
    const y0 = box.top + box.height / 2 + rand(-6, 6);
    const xb = x0 + rand(-26, 46);
    const yb = y0 - rand(18, 62);
    const x1 = target.x + rand(-16, 16);
    const y1 = target.y + rand(-16, 16);
    const spin = rand(-260, 260);

    const flight = shard.animate(
      [
        {
          transform: `translate(${x0}px, ${y0}px) rotate(0deg) scale(0.4)`,
          opacity: 0,
          easing: "cubic-bezier(0.2, 0.8, 0.3, 1)",
        },
        {
          transform: `translate(${xb}px, ${yb}px) rotate(${spin * 0.4}deg) scale(1)`,
          opacity: 1,
          offset: 0.34,
          easing: "cubic-bezier(0.6, 0, 0.85, 0.4)",
        },
        { transform: `translate(${x1}px, ${y1}px) rotate(${spin}deg) scale(0.45)`, opacity: 1 },
      ],
      { duration: rand(540, 760), delay: i * 16, fill: "both" },
    );
    flight.onfinish = () => {
      shard.remove();
      if (!landed) {
        landed = true;
        onLand();
      }
    };
  }
}

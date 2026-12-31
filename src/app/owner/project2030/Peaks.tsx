// Deterministic ridgelines. The skyline is decorative and never represents progress.
function ridge(points: number[], seed: number) {
  return (
    Array.from({ length: 501 }, (_, i) => {
      const x = i * 2,
        t = i / 25,
        k = Math.floor(t),
        a = points[k],
        b = points[k + 1] ?? a;
      const noise = [1, 2, 5, 13, 24].reduce(
        (v, w) => v + Math.sin(x / w + seed * w) * Math.sqrt(w) * 0.85,
        0,
      );
      return x + "," + (a + (b - a) * (t - k) + noise).toFixed(1);
    }).join(" ") + " 1000,360 0,360"
  );
}
export default function Peaks() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1000 360"
      preserveAspectRatio="none"
      className="absolute inset-0 w-full h-full"
    >
      <defs>
        <linearGradient id="dawn" x2="0" y2="1">
          <stop stopColor="#b6d4cc" />
          <stop offset=".6" stopColor="#fae7be" />
        </linearGradient>
        <linearGradient id="haze">
          <stop stopColor="#e5eee5" />
          <stop offset=".28" stopColor="#e5eee5" stopOpacity=".96" />
          <stop offset=".66" stopColor="#e5eee5" stopOpacity="0" />
        </linearGradient>
        <filter id="paper">
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".57"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      <path fill="url(#dawn)" d="M0 0h1000v360H0z" />
      <circle cx="704" cy="107" r="50" fill="#fff6d9" />
      <polygon
        fill="#b2c6b9"
        points={ridge(
          [
            230, 210, 170, 160, 170, 145, 154, 167, 130, 147, 160, 142, 105,
            149, 157, 130, 112, 144, 115, 95, 118,
          ],
          1,
        )}
      />
      <polygon
        fill="#83a9a1"
        points={ridge(
          [
            220, 240, 201, 200, 215, 225, 190, 162, 192, 204, 196, 168, 189,
            172, 197, 151, 122, 69, 131, 155, 128,
          ],
          2,
        )}
      />
      <polygon
        fill="#53877f"
        points={ridge(
          [
            240, 210, 232, 209, 231, 237, 211, 201, 169, 202, 232, 217, 229,
            246, 215, 229, 192, 166, 148, 110, 88,
          ],
          3,
        )}
      />
      <polygon
        fill="#32695f"
        points={ridge(
          [
            290, 280, 310, 290, 297, 289, 274, 273, 250, 231, 218, 237, 273,
            270, 292, 244, 227, 202, 209, 165, 126,
          ],
          4,
        )}
      />
      <polygon
        fill="#164b45"
        points={ridge(
          [
            350, 315, 326, 312, 335, 305, 327, 288, 292, 313, 290, 307, 320,
            312, 292, 301, 272, 251, 221, 209, 180,
          ],
          5,
        )}
      />
      <path fill="#103b37" d="M580 360Q815 350 1000 223V360Z" />
      {Array.from({ length: 120 }, (_, i) => {
        const x = 580 + i * 3.6,
          y = 362 - (10 * i) / 120 - 130 * (i / 120) ** 2,
          h = 5 + ((i * 43) % 17) * (i / 70);
        return (
          <path
            key={i}
            fill="#103b37"
            d={`M${x} ${y - h} l${h * 0.2} ${h + 6}h-${h * 0.4}z`}
          />
        );
      })}
      <path
        stroke="#244943"
        strokeWidth="2"
        fill="none"
        d="M562 83q8 0 12 5 5-7 13-7m16-17q6 0 9 4 4-5 10-5m-103 4q5 0 8 4 3-5 9-5"
      />
      <path fill="url(#haze)" d="M0 0h1000v360H0z" />
      <path filter="url(#paper)" opacity=".14" d="M0 0h1000v360H0z" />
    </svg>
  );
}

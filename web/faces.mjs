const cache = new Map();
const green = "#167152",
  blue = "#254674",
  red = "#b53632";
export function faceImage(face, style = "simple") {
  const key = face + style;
  if (cache.has(key)) return cache.get(key);
  const canvas = document.createElement("canvas");
  canvas.width = 144;
  canvas.height = 184;
  const c = canvas.getContext("2d");
  c.lineCap = "round";
  c.lineJoin = "round";
  const circle = (x, y, r, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  };
  const number = Number(face.replace(/\D/g, ""));
  if (face.startsWith("dot")) {
    const positions = {
      1: [[72, 92]],
      2: [
        [72, 52],
        [72, 132],
      ],
      3: [
        [40, 48],
        [72, 92],
        [104, 136],
      ],
      4: [
        [42, 50],
        [102, 50],
        [42, 134],
        [102, 134],
      ],
      5: [
        [42, 45],
        [102, 45],
        [72, 92],
        [42, 139],
        [102, 139],
      ],
      6: [
        [42, 45],
        [102, 45],
        [42, 92],
        [102, 92],
        [42, 139],
        [102, 139],
      ],
    }[number];
    for (const [i, [x, y]] of positions.entries()) {
      circle(x, y, number === 1 ? 43 : 19, i % 2 ? blue : green);
      circle(x, y, number === 1 ? 29 : 10, "#edf1df");
      circle(x, y, number === 1 ? 17 : 4, red);
    }
  } else if (face.startsWith("bam")) {
    const cols = number > 3 ? 2 : 1,
      rows = number / cols;
    for (let i = 0; i < number; i++) {
      const x = cols === 1 ? 72 : 44 + (i % 2) * 56,
        y = 32 + (Math.floor(i / cols) * 120) / Math.max(1, rows - 1);
      c.strokeStyle = i === number - 1 ? red : green;
      c.lineWidth = 10;
      c.beginPath();
      c.moveTo(x, y - 12);
      c.lineTo(x, y + 12);
      c.stroke();
      c.lineWidth = 4;
      for (const d of [-10, 0, 10]) {
        c.beginPath();
        c.moveTo(x - 7, y + d);
        c.lineTo(x + 7, y + d);
        c.stroke();
      }
    }
  } else if (face.startsWith("flower")) {
    c.strokeStyle = green;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(72, 93);
    c.lineTo(72, 160);
    c.stroke();
    for (const side of [-1, 1]) {
      c.fillStyle = green;
      c.beginPath();
      c.ellipse(72 + side * 17, 141, 22, 7, side * 0.6, 0, 7);
      c.fill();
    }
    const count = number === 1 ? 12 : 6;
    for (let i = 0; i < count; i++) {
      const a = (i * Math.PI * 2) / count;
      c.save();
      c.translate(72, 77);
      c.rotate(a);
      c.fillStyle = number === 1 ? "#edb541" : "#646ca5";
      c.beginPath();
      c.ellipse(0, -23, 12, 25, 0, 0, 7);
      c.fill();
      c.restore();
    }
    circle(
      72,
      77,
      number === 1 ? 22 : 13,
      number === 1 ? "#a77720" : "#34456e",
    );
  } else if (face === "white") {
    c.strokeStyle = blue;
    c.lineWidth = 6;
    c.strokeRect(28, 28, 88, 128);
    c.strokeStyle = red;
    c.lineWidth = 3;
    c.strokeRect(36, 36, 72, 112);
  } else {
    const chars = {
      char1: "一",
      char2: "二",
      char3: "三",
      red: "中",
      green: "發",
    };
    c.fillStyle = face === "red" ? red : face === "green" ? green : blue;
    c.font = `bold ${style === "classic" ? "88" : "96"}px "STKaiti","KaiTi","PingFang SC",serif`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(chars[face] || "?", 72, 93);
    if (style === "classic" && face.startsWith("char")) {
      c.fillStyle = red;
      c.font = "32px serif";
      c.fillText("萬", 72, 149);
    }
  }
  const data = canvas.toDataURL();
  cache.set(key, data);
  return data;
}
export function faceName(face) {
  const names = { dot: "筒", bam: "条", char: "字" };
  for (const prefix of Object.keys(names))
    if (face.startsWith(prefix))
      return face.slice(prefix.length) + names[prefix];
  return (
    {
      red: "红中",
      green: "绿发",
      white: "白板",
      flower1: "向日葵",
      flower2: "蓝花",
    }[face] || face
  );
}

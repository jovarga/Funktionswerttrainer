import { evaluatePolynomial } from "./polynomial";

export type FunctionPlot = {
  polynomial: { coefficients: readonly number[] };
  xTicks: readonly number[];
  yTicks: readonly number[];
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
};

export type GraphDerivativeOrder = -1 | 0 | 1 | 2;

export function graphSymbol(functionName: string, order: GraphDerivativeOrder, latex = false): string {
  if (order === -1) return functionName.toUpperCase();
  if (order === 0) return functionName;
  return functionName + (latex ? `^{${"\\prime".repeat(order)}}` : order === 1 ? "′" : "″");
}

export function drawFunctionGraph(canvas: HTMLCanvasElement, graph: FunctionPlot, compact = false): void {
  const { width, height } = canvas.getBoundingClientRect();
  if (width < 55 || height < 70) return;
  const pixelRatio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  const context = canvas.getContext("2d");
  if (!context) return;
  context.scale(pixelRatio, pixelRatio);
  const left = compact ? 25 : 36;
  const right = width - (compact ? 12 : 18);
  const top = compact ? 13 : 18;
  const bottom = height - (compact ? 20 : 31);
  const x = (value: number) => left + (value - graph.xMin) / (graph.xMax - graph.xMin) * (right - left);
  const y = (value: number) => bottom - (value - graph.yMin) / (graph.yMax - graph.yMin) * (bottom - top);
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.stroke();
  };
  const label = (value: number) => String(value).replace("-", "−");

  context.fillStyle = "#fffdf8";
  context.fillRect(0, 0, width, height);
  context.strokeStyle = "#dad8d0";
  context.fillStyle = "#434740";
  context.font = (compact ? "9px" : "11px") + " system-ui, sans-serif";
  context.textBaseline = "middle";
  context.textAlign = "center";
  graph.xTicks.forEach((value) => {
    line(x(value), top, x(value), bottom);
    if (!compact || width >= 160 || value % 2 === 0) {
      context.fillText(label(value), x(value), bottom + (compact ? 8 : 12));
    }
  });
  context.textAlign = "right";
  graph.yTicks.forEach((value) => {
    line(left, y(value), right, y(value));
    context.fillText(label(value), left - (compact ? 4 : 7), y(value));
  });
  context.strokeStyle = "#66675f";
  context.lineWidth = 1.4;
  line(left, y(0), right + 5, y(0));
  line(x(0), bottom, x(0), top - 7);
  context.font = (compact ? "italic 9px" : "italic 13px") + " system-ui, sans-serif";
  context.fillText("x", width - 2, y(0) - (compact ? 5 : 8));
  context.fillText("y", x(0) - 5, top - (compact ? 6 : 8));

  const samples = 240;
  const point = (index: number) => {
    const argument = graph.xMin + (graph.xMax - graph.xMin) * index / samples;
    return [x(argument), y(evaluatePolynomial(graph.polynomial.coefficients, argument))] as const;
  };
  context.strokeStyle = "#087d78";
  context.lineWidth = compact ? 2 : 2.7;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  context.moveTo(...point(0));
  for (let index = 1; index <= samples; index += 1) context.lineTo(...point(index));
  context.stroke();

  // An arrow at each end marks the continuation outside the window.
  for (const [end, inside] of [[0, 2], [samples, samples - 2]]) {
    const [tipX, tipY] = point(end);
    const [inX, inY] = point(inside);
    const angle = Math.atan2(tipY - inY, tipX - inX);
    for (const offset of [-0.5, 0.5]) {
      const arrowLength = compact ? 4 : 7;
      line(tipX, tipY, tipX - arrowLength * Math.cos(angle + offset), tipY - arrowLength * Math.sin(angle + offset));
    }
  }
}

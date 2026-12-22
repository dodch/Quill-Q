import React, { useState, useEffect, useRef, useCallback } from "react";
import ReactDOM from "react-dom/client";
import {
  BlockNoteEditor,
  BlockNoteSchema,
  defaultBlockSpecs,
  filterSuggestionItems,
  insertOrUpdateBlockForSlashMenu
} from "@blocknote/core";
import {
  BlockNoteView,
  SuggestionMenuController,
  getDefaultReactSlashMenuItems,
  createReactBlockSpec
} from "@blocknote/react";
import { BlockNoteView as MantineBlockNoteView } from "@blocknote/mantine";
import "@mantine/core/styles.css";
import "@blocknote/core/style.css";
import "@blocknote/mantine/style.css";

const QUILL_BANNER_TONES = [
  { id: "green", hex: "#16a34a" },
  { id: "terracotta", hex: "#d96b43" },
  { id: "blue", hex: "#2563eb" },
  { id: "amber", hex: "#d97706" },
  { id: "purple", hex: "#7c3aed" }
];

const CHART_PALETTE = ["#d96b43", "#2563eb", "#16a34a", "#d97706", "#7c3aed", "#0d9488"];

const QuillBannerBlock = createReactBlockSpec(
  {
    type: "quillBanner",
    propSchema: {
      tone: { default: "green" },
      variant: { default: "soft" }, // soft | solid
      title: { default: "Section Heading" },
      body: { default: "Write your key takeaway or introduction here..." }
    },
    content: "none"
  },
  {
    render: ({ block, editor }) => {
      const tone = block.props.tone || "green";
      const isSolid = block.props.variant === "solid";
      const editable = editor.isEditable;

      return (
        <div
          className={`bn-quill-banner${isSolid ? " is-solid" : ""}`}
          data-tone={tone}
          contentEditable={false}
        >
          {editable && (
            <div className="bn-quill-banner-controls">
              {QUILL_BANNER_TONES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`bn-quill-tone-dot${tone === t.id ? " active" : ""}`}
                  style={{ background: t.hex }}
                  title={`Color: ${t.id}`}
                  onClick={() => editor.updateBlock(block, { props: { tone: t.id } })}
                />
              ))}
              <button
                type="button"
                className="bn-quill-style-toggle"
                onClick={() =>
                  editor.updateBlock(block, { props: { variant: isSolid ? "soft" : "solid" } })
                }
              >
                {isSolid ? "Soft Callout" : "Solid Header"}
              </button>
            </div>
          )}
          {editable ? (
            <>
              <input
                type="text"
                className="bn-quill-banner-title"
                value={block.props.title}
                placeholder="Banner title..."
                onChange={(e) => editor.updateBlock(block, { props: { title: e.target.value } })}
              />
              <textarea
                rows={2}
                className="bn-quill-banner-body"
                value={block.props.body}
                placeholder="Add description or subtitle..."
                onChange={(e) => editor.updateBlock(block, { props: { body: e.target.value } })}
              />
            </>
          ) : (
            <>
              {block.props.title && <div className="bn-quill-banner-title">{block.props.title}</div>}
              {block.props.body && <div className="bn-quill-banner-body">{block.props.body}</div>}
            </>
          )}
        </div>
      );
    }
  }
);

const QuillChartBlock = createReactBlockSpec(
  {
    type: "quillChart",
    propSchema: {
      title: { default: "" },
      chartType: { default: "bar" }, // bar | column | donut
      unit: { default: "" },
      data: { default: "" }
    },
    content: "none"
  },
  {
    render: ({ block, editor }) => {
      const editable = editor.isEditable;
      const chartType = block.props.chartType || "bar";
      const unit = block.props.unit || "";

      const parseRows = (raw) =>
        (raw || "")
          .split(/\r?\n/)
          .map((line) => {
            const sepIdx = line.indexOf(":") !== -1 ? line.indexOf(":") : line.indexOf(",");
            if (sepIdx === -1) return null;
            const label = line.slice(0, sepIdx).trim();
            const val = parseFloat(line.slice(sepIdx + 1).trim());
            if (!label || !Number.isFinite(val)) return null;
            return { label, val: Math.max(0, val) };
          })
          .filter(Boolean);

      const rows = parseRows(block.props.data);
      const maxVal = Math.max(1, ...rows.map((r) => r.val));
      const totalVal = rows.reduce((sum, r) => sum + r.val, 0);

      const [showEditor, setShowEditor] = useState(rows.length === 0);
      const [inputMode, setInputMode] = useState("rows"); // rows | csv
      const [draftLabel, setDraftLabel] = useState("");
      const [draftValue, setDraftValue] = useState("");

      const updateRows = (nextRows) => {
        const serialized = nextRows.map((r) => `${r.label}: ${r.val}`).join("\n");
        editor.updateBlock(block, { props: { data: serialized } });
      };

      const addRow = () => {
        const lbl = draftLabel.trim();
        const num = parseFloat(draftValue);
        if (!lbl || !Number.isFinite(num)) return;
        updateRows([...rows, { label: lbl, val: Math.max(0, num) }]);
        setDraftLabel("");
        setDraftValue("");
      };

      const formatVal = (v) => {
        const rounded = Number.isInteger(v) ? String(v) : v.toFixed(1).replace(/\.0$/, "");
        return unit ? `${rounded}${unit}` : rounded;
      };

      // SVG Donut math
      const radius = 56;
      const circumference = 2 * Math.PI * radius;
      let cumulative = 0;

      return (
        <div className="bn-quill-chart" contentEditable={false}>
          <div className="bn-quill-chart-header">
            {editable ? (
              <input
                type="text"
                className="bn-quill-chart-title"
                value={block.props.title}
                placeholder="Untitled Chart"
                onChange={(e) => editor.updateBlock(block, { props: { title: e.target.value } })}
              />
            ) : (
              block.props.title && <div className="bn-quill-chart-title">{block.props.title}</div>
            )}

            {editable && (
              <div className="bn-quill-chart-toolbar">
                <div className="bn-quill-chart-types" role="tablist" aria-label="Chart type">
                  {[
                    { id: "bar", label: "Bars" },
                    { id: "column", label: "Columns" },
                    { id: "donut", label: "Donut" }
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`bn-chart-pill${chartType === t.id ? " active" : ""}`}
                      onClick={() => editor.updateBlock(block, { props: { chartType: t.id } })}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                {rows.length > 0 && (
                  <button
                    type="button"
                    className={`bn-chart-pill${showEditor ? " active" : ""}`}
                    onClick={() => setShowEditor((prev) => !prev)}
                  >
                    {showEditor ? "Done" : "Edit Data"}
                  </button>
                )}
              </div>
            )}
          </div>

          {rows.length === 0 ? (
            <div className="bn-quill-chart-empty">
              {editable
                ? "Add your first label and value below to build this chart."
                : "No chart data yet."}
            </div>
          ) : chartType === "column" ? (
            <div className="bn-quill-chart-columns">
              {rows.map((r, i) => (
                <div className="bn-quill-col-item" key={`${r.label}-${i}`}>
                  <span className="bn-quill-col-val">{formatVal(r.val)}</span>
                  <div className="bn-quill-col-track">
                    <div
                      className="bn-quill-col-fill"
                      style={{
                        height: `${Math.max(4, (r.val / maxVal) * 100)}%`,
                        background: CHART_PALETTE[i % CHART_PALETTE.length]
                      }}
                    />
                  </div>
                  <span className="bn-quill-col-label" title={r.label}>{r.label}</span>
                </div>
              ))}
            </div>
          ) : chartType === "donut" ? (
            <div className="bn-quill-chart-donut-wrap">
              <svg className="bn-quill-donut-svg" viewBox="0 0 144 144" aria-label={block.props.title || "Donut chart"}>
                <circle cx="72" cy="72" r={radius} fill="none" strokeWidth="18" className="bn-quill-donut-bg" />
                {totalVal > 0 && rows.map((r, i) => {
                  const pct = r.val / totalVal;
                  const dash = pct * circumference;
                  const offset = -cumulative * circumference;
                  cumulative += pct;
                  return (
                    <circle
                      key={`${r.label}-${i}`}
                      cx="72"
                      cy="72"
                      r={radius}
                      fill="none"
                      stroke={CHART_PALETTE[i % CHART_PALETTE.length]}
                      strokeWidth="18"
                      strokeDasharray={`${dash} ${circumference}`}
                      strokeDashoffset={offset}
                      transform="rotate(-90 72 72)"
                    />
                  );
                })}
                <text x="72" y="69" textAnchor="middle" className="bn-quill-donut-total">{formatVal(totalVal)}</text>
                <text x="72" y="85" textAnchor="middle" className="bn-quill-donut-sub">Total</text>
              </svg>
              <div className="bn-quill-donut-legend">
                {rows.map((r, i) => {
                  const pct = totalVal > 0 ? Math.round((r.val / totalVal) * 100) : 0;
                  return (
                    <div className="bn-quill-legend-row" key={`${r.label}-${i}`}>
                      <span className="bn-quill-legend-dot" style={{ background: CHART_PALETTE[i % CHART_PALETTE.length] }} />
                      <span className="bn-quill-legend-label">{r.label}</span>
                      <span className="bn-quill-legend-val">{formatVal(r.val)} ({pct}%)</span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="bn-quill-chart-bars">
              {rows.map((r, i) => (
                <div className="bn-quill-chart-row" key={`${r.label}-${i}`}>
                  <span className="bn-quill-chart-label" title={r.label}>{r.label}</span>
                  <div className="bn-quill-chart-track">
                    <div
                      className="bn-quill-chart-fill"
                      style={{
                        width: `${Math.min(100, (r.val / maxVal) * 100)}%`,
                        background: CHART_PALETTE[i % CHART_PALETTE.length]
                      }}
                    />
                  </div>
                  <span className="bn-quill-chart-val">{formatVal(r.val)}</span>
                </div>
              ))}
            </div>
          )}

          {editable && (showEditor || rows.length === 0) && (
            <div className="bn-quill-chart-builder">
              <div className="bn-quill-builder-top">
                <div className="bn-quill-chart-types">
                  <button
                    type="button"
                    className={`bn-chart-pill${inputMode === "rows" ? " active" : ""}`}
                    onClick={() => setInputMode("rows")}
                  >
                    Row Builder
                  </button>
                  <button
                    type="button"
                    className={`bn-chart-pill${inputMode === "csv" ? " active" : ""}`}
                    onClick={() => setInputMode("csv")}
                  >
                    Paste CSV
                  </button>
                </div>
                <input
                  type="text"
                  className="bn-chart-unit-input"
                  value={unit}
                  maxLength={6}
                  placeholder="Unit (%, $, pts)"
                  title="Optional unit suffix"
                  onChange={(e) => editor.updateBlock(block, { props: { unit: e.target.value } })}
                />
              </div>

              {inputMode === "csv" ? (
                <textarea
                  className="bn-quill-chart-editor"
                  rows={Math.max(3, Math.min(8, rows.length + 1))}
                  value={block.props.data}
                  placeholder={"One item per line:\nCategory A: 40\nCategory B: 65"}
                  onChange={(e) => editor.updateBlock(block, { props: { data: e.target.value } })}
                />
              ) : (
                <div className="bn-quill-row-editor">
                  {rows.map((r, i) => (
                    <div className="bn-quill-edit-row" key={`edit-${i}`}>
                      <span className="bn-quill-legend-dot" style={{ background: CHART_PALETTE[i % CHART_PALETTE.length] }} />
                      <input
                        type="text"
                        className="bn-quill-cell-input"
                        value={r.label}
                        placeholder="Label"
                        onChange={(e) => {
                          const next = rows.slice();
                          next[i] = { ...next[i], label: e.target.value };
                          updateRows(next);
                        }}
                      />
                      <input
                        type="number"
                        className="bn-quill-cell-input is-num"
                        value={r.val}
                        step="any"
                        onChange={(e) => {
                          const num = parseFloat(e.target.value);
                          const next = rows.slice();
                          next[i] = { ...next[i], val: Number.isFinite(num) ? Math.max(0, num) : 0 };
                          updateRows(next);
                        }}
                      />
                      <button
                        type="button"
                        className="bn-quill-row-del"
                        title="Remove row"
                        onClick={() => updateRows(rows.filter((_, idx) => idx !== i))}
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                  <div className="bn-quill-edit-row is-add">
                    <input
                      type="text"
                      className="bn-quill-cell-input"
                      value={draftLabel}
                      placeholder="New label..."
                      onChange={(e) => setDraftLabel(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addRow(); } }}
                    />
                    <input
                      type="number"
                      className="bn-quill-cell-input is-num"
                      value={draftValue}
                      step="any"
                      placeholder="Value"
                      onChange={(e) => setDraftValue(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addRow(); } }}
                    />
                    <button type="button" className="bn-quill-row-add" onClick={addRow}>+ Add</button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      );
    }
  }
);

const DIAGRAM_NODE_W = 148;
const DIAGRAM_NODE_H = 58;
const DIAGRAM_VIEW_W = 760;
const DIAGRAM_VIEW_H = 380;

function computeEdgeEndpoints(a, b) {
  const ax = a.x + DIAGRAM_NODE_W / 2;
  const ay = a.y + DIAGRAM_NODE_H / 2;
  const bx = b.x + DIAGRAM_NODE_W / 2;
  const by = b.y + DIAGRAM_NODE_H / 2;
  const dx = bx - ax;
  const dy = by - ay;
  if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) {
    return { x1: ax, y1: ay, x2: bx, y2: by, mx: ax, my: ay };
  }
  const hitBox = (cx, cy, vx, vy) => {
    const hw = DIAGRAM_NODE_W / 2 + 2;
    const hh = DIAGRAM_NODE_H / 2 + 2;
    const tx = Math.abs(vx) > 0.001 ? hw / Math.abs(vx) : Infinity;
    const ty = Math.abs(vy) > 0.001 ? hh / Math.abs(vy) : Infinity;
    const t = Math.min(tx, ty);
    return { x: cx + vx * t, y: cy + vy * t };
  };
  const start = hitBox(ax, ay, dx, dy);
  const end = hitBox(bx, by, -dx, -dy);
  return {
    x1: start.x,
    y1: start.y,
    x2: end.x,
    y2: end.y,
    mx: (start.x + end.x) / 2,
    my: (start.y + end.y) / 2
  };
}

const QuillDiagramBlock = createReactBlockSpec(
  {
    type: "quillDiagram",
    propSchema: {
      title: { default: "" },
      graph: { default: "" } // JSON: { nodes: [{id,label,sub,x,y}], edges: [{id,from,to,label}] }
    },
    content: "none"
  },
  {
    render: ({ block, editor }) => {
      const editable = editor.isEditable;
      const svgRef = useRef(null);

      const parseGraph = () => {
        try {
          if (!block.props.graph) return { nodes: [], edges: [] };
          const g = JSON.parse(block.props.graph);
          return {
            nodes: Array.isArray(g.nodes) ? g.nodes : [],
            edges: Array.isArray(g.edges) ? g.edges : []
          };
        } catch (e) {
          return { nodes: [], edges: [] };
        }
      };

      const graph = parseGraph();
      const [mode, setMode] = useState("select"); // select | connect
      const [connectFrom, setConnectFrom] = useState(null);
      const [selectedNodeId, setSelectedNodeId] = useState(null);
      const [selectedEdgeId, setSelectedEdgeId] = useState(null);
      const [showControls, setShowControls] = useState(true);
      const dragRef = useRef(null);
      const [dragPreview, setDragPreview] = useState(null);

      const saveGraph = (next) => {
        editor.updateBlock(block, { props: { graph: JSON.stringify(next) } });
      };

      const getSvgCoords = (ev) => {
        const svg = svgRef.current;
        if (!svg) return { x: 0, y: 0 };
        const rect = svg.getBoundingClientRect();
        return {
          x: ((ev.clientX - rect.left) / rect.width) * DIAGRAM_VIEW_W,
          y: ((ev.clientY - rect.top) / rect.height) * DIAGRAM_VIEW_H
        };
      };

      const addNode = () => {
        const count = graph.nodes.length;
        const col = count % 3;
        const row = Math.floor(count / 3);
        const x = Math.min(DIAGRAM_VIEW_W - DIAGRAM_NODE_W - 18, 36 + col * 240);
        const y = Math.min(DIAGRAM_VIEW_H - DIAGRAM_NODE_H - 18, 34 + row * 105);
        const id = `n-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
        const nextNode = { id, label: `Box ${count + 1}`, sub: "", x, y };
        saveGraph({ nodes: [...graph.nodes, nextNode], edges: graph.edges });
        setSelectedNodeId(id);
        setSelectedEdgeId(null);
        setMode("select");
      };

      const activeNodes = dragPreview
        ? graph.nodes.map((n) => (n.id === dragPreview.id ? { ...n, x: dragPreview.x, y: dragPreview.y } : n))
        : graph.nodes;
      const nodeMap = new Map(activeNodes.map((n) => [n.id, n]));
      const selectedNode = selectedNodeId ? nodeMap.get(selectedNodeId) : null;
      const selectedEdge = selectedEdgeId ? graph.edges.find((e) => e.id === selectedEdgeId) : null;

      const handleNodePointerDown = (ev, node) => {
        if (!editable) return;
        ev.stopPropagation();
        if (mode === "connect") {
          if (!connectFrom) {
            setConnectFrom(node.id);
          } else if (connectFrom !== node.id) {
            const exists = graph.edges.some((e) => e.from === connectFrom && e.to === node.id);
            if (!exists) {
              const eid = `e-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
              saveGraph({
                nodes: graph.nodes,
                edges: [...graph.edges, { id: eid, from: connectFrom, to: node.id, label: "" }]
              });
              setSelectedEdgeId(eid);
              setSelectedNodeId(null);
            }
            setConnectFrom(null);
            setMode("select");
          } else {
            setConnectFrom(null);
          }
          return;
        }
        const pt = getSvgCoords(ev);
        dragRef.current = { id: node.id, dx: pt.x - node.x, dy: pt.y - node.y, moved: false };
        setSelectedNodeId(node.id);
        setSelectedEdgeId(null);
        try { ev.currentTarget.setPointerCapture(ev.pointerId); } catch (e) {}
      };

      const handleSvgPointerMove = (ev) => {
        if (!dragRef.current) return;
        const pt = getSvgCoords(ev);
        const nx = Math.max(8, Math.min(DIAGRAM_VIEW_W - DIAGRAM_NODE_W - 8, Math.round(pt.x - dragRef.current.dx)));
        const ny = Math.max(8, Math.min(DIAGRAM_VIEW_H - DIAGRAM_NODE_H - 8, Math.round(pt.y - dragRef.current.dy)));
        dragRef.current.moved = true;
        setDragPreview({ id: dragRef.current.id, x: nx, y: ny });
      };

      const handleSvgPointerUp = () => {
        if (!dragRef.current) return;
        const finished = dragPreview;
        dragRef.current = null;
        setDragPreview(null);
        if (finished) {
          saveGraph({
            nodes: graph.nodes.map((n) => (n.id === finished.id ? { ...n, x: finished.x, y: finished.y } : n)),
            edges: graph.edges
          });
        }
      };

      const markerId = `qdiag-arrow-${block.id || "m"}`;

      return (
        <div className="bn-quill-diagram" contentEditable={false}>
          <div className="bn-quill-chart-header">
            {editable ? (
              <input
                type="text"
                className="bn-quill-chart-title"
                value={block.props.title}
                placeholder="Untitled Diagram"
                onChange={(e) => editor.updateBlock(block, { props: { title: e.target.value } })}
              />
            ) : (
              block.props.title && <div className="bn-quill-chart-title">{block.props.title}</div>
            )}

            {editable && (
              <div className="bn-quill-chart-toolbar">
                {showControls && (
                  <>
                    <button type="button" className="bn-chart-pill is-accent" onClick={addNode}>+ Box</button>
                    <button
                      type="button"
                      className={`bn-chart-pill${mode === "connect" ? " active" : ""}`}
                      disabled={graph.nodes.length < 2}
                      onClick={() => {
                        setMode((m) => (m === "connect" ? "select" : "connect"));
                        setConnectFrom(null);
                      }}
                    >
                      {mode === "connect" ? (connectFrom ? "Pick target..." : "Pick source...") : "Connect"}
                    </button>
                  </>
                )}
                {graph.nodes.length > 0 && (
                  <button
                    type="button"
                    className={`bn-chart-pill${showControls ? " active" : ""}`}
                    onClick={() => {
                      setShowControls((s) => !s);
                      setMode("select");
                      setConnectFrom(null);
                      setSelectedNodeId(null);
                      setSelectedEdgeId(null);
                    }}
                  >
                    {showControls ? "Done" : "Edit"}
                  </button>
                )}
              </div>
            )}
          </div>

          {graph.nodes.length === 0 ? (
            <div className="bn-quill-chart-empty">
              {editable ? (
                <span>
                  Click <strong>+ Box</strong> to add nodes, drag them anywhere, and click <strong>Connect</strong> to draw labeled arrows.
                </span>
              ) : (
                "No diagram nodes yet."
              )}
            </div>
          ) : (
            <div className="bn-quill-diagram-canvas-wrap">
              <svg
                ref={svgRef}
                className={`bn-quill-diagram-svg${mode === "connect" ? " is-connecting" : ""}`}
                viewBox={`0 0 ${DIAGRAM_VIEW_W} ${DIAGRAM_VIEW_H}`}
                onPointerMove={handleSvgPointerMove}
                onPointerUp={handleSvgPointerUp}
                onPointerLeave={handleSvgPointerUp}
                onClick={() => {
                  if (mode === "select") {
                    setSelectedNodeId(null);
                    setSelectedEdgeId(null);
                  }
                }}
              >
                <defs>
                  <marker id={markerId} markerWidth="9" markerHeight="7" refX="8" refY="3.5" orient="auto">
                    <polygon points="0 0, 9 3.5, 0 7" className="bn-qdiag-arrowhead" />
                  </marker>
                </defs>

                {graph.edges.map((edge) => {
                  const a = nodeMap.get(edge.from);
                  const b = nodeMap.get(edge.to);
                  if (!a || !b) return null;
                  const ep = computeEdgeEndpoints(a, b);
                  const isSel = selectedEdgeId === edge.id && editable && showControls;
                  return (
                    <g
                      key={edge.id}
                      className={`bn-qdiag-edge${isSel ? " is-selected" : ""}`}
                      onClick={(ev) => {
                        if (!editable || !showControls) return;
                        ev.stopPropagation();
                        setSelectedEdgeId(edge.id);
                        setSelectedNodeId(null);
                      }}
                    >
                      <line x1={ep.x1} y1={ep.y1} x2={ep.x2} y2={ep.y2} className="bn-qdiag-edge-hit" />
                      <line x1={ep.x1} y1={ep.y1} x2={ep.x2} y2={ep.y2} className="bn-qdiag-edge-line" markerEnd={`url(#${markerId})`} />
                      {edge.label && (
                        <g transform={`translate(${ep.mx}, ${ep.my})`}>
                          <rect x={-Math.max(24, edge.label.length * 4 + 8)} y={-10} width={Math.max(48, edge.label.length * 8 + 16)} height={20} rx={6} className="bn-qdiag-edge-pill" />
                          <text textAnchor="middle" dy="4" className="bn-qdiag-edge-label">{edge.label}</text>
                        </g>
                      )}
                    </g>
                  );
                })}

                {activeNodes.map((node) => {
                  const isSel = editable && showControls && (selectedNodeId === node.id || connectFrom === node.id);
                  return (
                    <g
                      key={node.id}
                      transform={`translate(${node.x}, ${node.y})`}
                      className={`bn-qdiag-node${isSel ? " is-selected" : ""}${editable ? " is-editable" : ""}`}
                      onPointerDown={(ev) => handleNodePointerDown(ev, node)}
                    >
                      <rect width={DIAGRAM_NODE_W} height={DIAGRAM_NODE_H} rx={9} className="bn-qdiag-node-box" />
                      <text
                        x={DIAGRAM_NODE_W / 2}
                        y={node.sub ? 24 : 33}
                        textAnchor="middle"
                        className="bn-qdiag-node-title"
                      >
                        {node.label}
                      </text>
                      {node.sub && (
                        <text
                          x={DIAGRAM_NODE_W / 2}
                          y={43}
                          textAnchor="middle"
                          className="bn-qdiag-node-sub"
                        >
                          {node.sub}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          )}

          {editable && showControls && selectedNode && (
            <div className="bn-qdiag-inspector">
              <span className="bn-qdiag-insp-tag">Box</span>
              <input
                type="text"
                className="bn-quill-cell-input"
                value={selectedNode.label}
                placeholder="Label"
                onChange={(e) => saveGraph({
                  nodes: graph.nodes.map((n) => (n.id === selectedNode.id ? { ...n, label: e.target.value } : n)),
                  edges: graph.edges
                })}
              />
              <input
                type="text"
                className="bn-quill-cell-input is-sub"
                value={selectedNode.sub || ""}
                placeholder="Value / subtitle"
                onChange={(e) => saveGraph({
                  nodes: graph.nodes.map((n) => (n.id === selectedNode.id ? { ...n, sub: e.target.value } : n)),
                  edges: graph.edges
                })}
              />
              <button
                type="button"
                className="bn-quill-row-del"
                title="Delete box"
                onClick={() => {
                  saveGraph({
                    nodes: graph.nodes.filter((n) => n.id !== selectedNode.id),
                    edges: graph.edges.filter((e) => e.from !== selectedNode.id && e.to !== selectedNode.id)
                  });
                  setSelectedNodeId(null);
                }}
              >
                &times;
              </button>
            </div>
          )}

          {editable && showControls && selectedEdge && (
            <div className="bn-qdiag-inspector">
              <span className="bn-qdiag-insp-tag">Arrow</span>
              <input
                type="text"
                className="bn-quill-cell-input"
                value={selectedEdge.label || ""}
                placeholder="Arrow label (e.g. 0.0253, leads to...)"
                onChange={(e) => saveGraph({
                  nodes: graph.nodes,
                  edges: graph.edges.map((edg) => (edg.id === selectedEdge.id ? { ...edg, label: e.target.value } : edg))
                })}
              />
              <button
                type="button"
                className="bn-quill-row-del"
                title="Delete arrow"
                onClick={() => {
                  saveGraph({
                    nodes: graph.nodes,
                    edges: graph.edges.filter((edg) => edg.id !== selectedEdge.id)
                  });
                  setSelectedEdgeId(null);
                }}
              >
                &times;
              </button>
            </div>
          )}
        </div>
      );
    }
  }
);

const quillEditorSchema = BlockNoteSchema.create({
  blockSpecs: {
    ...defaultBlockSpecs,
    quillBanner: QuillBannerBlock(),
    quillChart: QuillChartBlock(),
    quillDiagram: QuillDiagramBlock()
  }
});

function getQuillSlashMenuItems(ed) {
  const defaults = getDefaultReactSlashMenuItems(ed);
  return [
    ...defaults,
    {
      title: "Colored Banner / Callout",
      subtext: "PDF-style header banner or highlighted note box",
      group: "Quill-Q Blocks",
      aliases: ["banner", "callout", "box", "header", "card"],
      icon: <span style={{ fontSize: 15 }}>🎨</span>,
      onItemClick: () =>
        insertOrUpdateBlockForSlashMenu(ed, {
          type: "quillBanner",
          props: {
            tone: "green",
            variant: "solid",
            title: "Section Title",
            body: "Subtitle or key takeaway..."
          }
        })
    },
    {
      title: "Chart (Bars / Columns / Donut)",
      subtext: "Interactive chart builder with live preview & CSV paste",
      group: "Quill-Q Blocks",
      aliases: ["chart", "graph", "bar", "column", "donut", "pie", "data", "stats"],
      icon: <span style={{ fontSize: 15 }}>📊</span>,
      onItemClick: () =>
        insertOrUpdateBlockForSlashMenu(ed, {
          type: "quillChart",
          props: {
            title: "",
            chartType: "bar",
            unit: "",
            data: ""
          }
        })
    },
    {
      title: "Flow Diagram (Boxes & Arrows)",
      subtext: "Draggable boxes with labeled directional arrows",
      group: "Quill-Q Blocks",
      aliases: ["diagram", "flow", "flowchart", "network", "arrows", "nodes", "map"],
      icon: <span style={{ fontSize: 15 }}>🕸️</span>,
      onItemClick: () =>
        insertOrUpdateBlockForSlashMenu(ed, {
          type: "quillDiagram",
          props: {
            title: "",
            graph: ""
          }
        })
    }
  ];
}

/**
 * Tracks the active document reading theme (circadian/manual override or OS dark mode).
 */
function useSystemDarkMode() {
  const getIsDark = () => {
    if (typeof document !== "undefined" && document.body) {
      const explicit = document.body.getAttribute("data-doc-theme");
      if (explicit) return explicit === "dark";
    }
    return (
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    );
  };

  const [isDark, setIsDark] = useState(getIsDark);

  useEffect(() => {
    const sync = () => setIsDark(getIsDark());
    sync();

    window.addEventListener("quill-doc-theme-change", sync);
    const mql =
      typeof window !== "undefined" && typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-color-scheme: dark)")
        : null;
    if (mql) {
      if (typeof mql.addEventListener === "function") {
        mql.addEventListener("change", sync);
      } else {
        mql.addListener(sync);
      }
    }

    return () => {
      window.removeEventListener("quill-doc-theme-change", sync);
      if (mql) {
        if (typeof mql.removeEventListener === "function") {
          mql.removeEventListener("change", sync);
        } else {
          mql.removeListener(sync);
        }
      }
    };
  }, []);

  return isDark;
}

/**
 * Helper to check if an editor instance can perform undo.
 */
function checkCanUndo(ed) {
  if (!ed) return false;
  try {
    if (ed._stateManager && typeof ed._stateManager.can === "function") {
      return Boolean(ed._stateManager.can(() => ed.undo()));
    }
  } catch (e) {}
  return false;
}

/**
 * Helper to check if an editor instance can perform redo.
 */
function checkCanRedo(ed) {
  if (!ed) return false;
  try {
    if (ed._stateManager && typeof ed._stateManager.can === "function") {
      return Boolean(ed._stateManager.can(() => ed.redo()));
    }
  } catch (e) {}
  return false;
}

/**
 * Draws a 5-pointed star onto a canvas context.
 */
function drawStar(ctx, cx, cy, spikes, outerRadius, innerRadius, fill, stroke, strokeWidth) {
  let rot = (Math.PI / 2) * 3;
  let x = cx;
  let y = cy;
  const step = Math.PI / spikes;

  ctx.beginPath();
  ctx.moveTo(cx, cy - outerRadius);

  for (let i = 0; i < spikes; i++) {
    x = cx + Math.cos(rot) * outerRadius;
    y = cy + Math.sin(rot) * outerRadius;
    ctx.lineTo(x, y);
    rot += step;

    x = cx + Math.cos(rot) * innerRadius;
    y = cy + Math.sin(rot) * innerRadius;
    ctx.lineTo(x, y);
    rot += step;
  }
  ctx.lineTo(cx, cy - outerRadius);
  ctx.closePath();

  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeWidth || 1.5;
    ctx.stroke();
  }
}

/**
 * Renders an individual vector stroke or stamp on the page canvas.
 */
function renderSingleStroke(ctx, stroke, width, height) {
  if (!stroke) return;
  const baseScale = width / 816; // 816 is standard universal A4 sheet width

  if (stroke.type === "stamp") {
    const x = stroke.pos.x * width;
    const y = stroke.pos.y * height;
    const s = Math.max(16, (stroke.size || 4) * 5 * baseScale);

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (stroke.stampType === "check") {
      ctx.strokeStyle = stroke.color || "#e03131";
      ctx.lineWidth = Math.max(2.5, 3.5 * baseScale);
      ctx.beginPath();
      ctx.moveTo(x - s * 0.5, y);
      ctx.lineTo(x - s * 0.1, y + s * 0.5);
      ctx.lineTo(x + s * 0.7, y - s * 0.6);
      ctx.stroke();
    } else if (stroke.stampType === "cross") {
      ctx.strokeStyle = stroke.color || "#e03131";
      ctx.lineWidth = Math.max(2.5, 3.5 * baseScale);
      ctx.beginPath();
      ctx.moveTo(x - s * 0.5, y - s * 0.5);
      ctx.lineTo(x + s * 0.5, y + s * 0.5);
      ctx.moveTo(x + s * 0.5, y - s * 0.5);
      ctx.lineTo(x - s * 0.5, y + s * 0.5);
      ctx.stroke();
    } else if (stroke.stampType === "star") {
      drawStar(ctx, x, y, 5, s * 0.7, s * 0.35, "#f59f00", "#e67700", 2 * baseScale);
    }
    ctx.restore();
    return;
  }

  // Freehand path
  const pts = stroke.points;
  if (!pts || pts.length === 0) return;

  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (stroke.isEraser) {
    ctx.globalCompositeOperation = "destination-out";
    ctx.strokeStyle = "rgba(0,0,0,1)";
    ctx.lineWidth = Math.max(14, (stroke.size || 4) * 4 * baseScale);
  } else {
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = stroke.color || "#e03131";
    ctx.lineWidth = Math.max(1.8, (stroke.size || 3.5) * baseScale);
  }

  const px = pts.map((p) => ({ x: p.x * width, y: p.y * height }));

  if (px.length === 1) {
    ctx.beginPath();
    ctx.arc(px[0].x, px[0].y, ctx.lineWidth / 2, 0, Math.PI * 2);
    if (stroke.isEraser) {
      ctx.fillStyle = "rgba(0,0,0,1)";
    } else {
      ctx.fillStyle = ctx.strokeStyle;
    }
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(px[0].x, px[0].y);

  for (let i = 1; i < px.length - 1; i++) {
    const mx = (px[i].x + px[i + 1].x) / 2;
    const my = (px[i].y + px[i + 1].y) / 2;
    ctx.quadraticCurveTo(px[i].x, px[i].y, mx, my);
  }

  const last = px[px.length - 1];
  const prev = px[px.length - 2];
  ctx.quadraticCurveTo(prev.x, prev.y, last.x, last.y);
  ctx.stroke();
  ctx.restore();
}

/**
 * Canvas layer mounted directly over an A4 sheet for freehand handwriting / teacher red marks.
 */
function PageAnnotationCanvas({
  pageId,
  strokes = [],
  penActive = false,
  penTool = "pen",
  penColor = "#1971c2",
  penSize = 3.5,
  isTeacher = false,
  onAddStroke,
  colorScheme = "light"
}) {
  const canvasRef = useRef(null);
  const activeStrokeRef = useRef(null);
  const isDrawingRef = useRef(false);

  const redrawAllStrokes = useCallback((canvas, currentStrokes, inProgressStroke = null) => {
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const maxCanvasDim = 4096;
    const targetW = Math.min(Math.round(width * dpr), maxCanvasDim);
    const targetH = Math.min(Math.round(height * dpr), maxCanvasDim);
    const scaleX = targetW / width;
    const scaleY = targetH / height;

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(scaleX, scaleY);

    const list = [...(currentStrokes || [])];
    if (inProgressStroke) {
      list.push(inProgressStroke);
    }

    // Separate student strokes and teacher marks
    const studentStrokes = list.filter((s) => s.authorRole !== "teacher" && !s.isTeacherMark);
    const teacherStrokes = list.filter((s) => s.authorRole === "teacher" || s.isTeacherMark);

    const hasStudentEraser = studentStrokes.some((s) => s.isEraser);

    // If there are no teacher marks OR no student eraser strokes, simple fast render
    if (!hasStudentEraser || teacherStrokes.length === 0) {
      for (const stroke of studentStrokes) {
        renderSingleStroke(ctx, stroke, width, height);
      }
      for (const stroke of teacherStrokes) {
        renderSingleStroke(ctx, stroke, width, height);
      }
      ctx.restore();
      return;
    }

    // Protection Engine: Render student strokes (with student erasers) to an isolated offscreen canvas
    // so student eraser strokes (destination-out) only erase student ink!
    const offscreen = document.createElement("canvas");
    offscreen.width = canvas.width;
    offscreen.height = canvas.height;
    const offCtx = offscreen.getContext("2d");
    offCtx.scale(dpr, dpr);

    for (const stroke of studentStrokes) {
      renderSingleStroke(offCtx, stroke, width, height);
    }

    // Blit student markings to main canvas
    ctx.drawImage(offscreen, 0, 0, width, height);

    // Draw teacher marks ON TOP: Teacher red pen, stars & grading marks remain 100% immune to student erasers!
    for (const stroke of teacherStrokes) {
      renderSingleStroke(ctx, stroke, width, height);
    }

    ctx.restore();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ro = new ResizeObserver(() => {
      redrawAllStrokes(canvas, strokes);
    });

    ro.observe(canvas);
    redrawAllStrokes(canvas, strokes);

    return () => ro.disconnect();
  }, [strokes, redrawAllStrokes]);

  const handlePointerDown = (e) => {
    if (!penActive) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (err) {}
    isDrawingRef.current = true;

    const rect = canvas.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

    if (penTool === "check" || penTool === "cross" || penTool === "star") {
      // ONLY teachers can add stars, checkmarks and crosses!
      if (!isTeacher) {
        isDrawingRef.current = false;
        return;
      }

      const stampStroke = {
        id: "stamp-" + Date.now() + "-" + Math.random().toString(36).substr(2, 4),
        type: "stamp",
        stampType: penTool,
        authorRole: "teacher",
        isTeacherMark: true,
        color: penTool === "star" ? "#f59f00" : penColor,
        size: penSize,
        pos: { x: nx, y: ny }
      };
      if (onAddStroke) onAddStroke(pageId, stampStroke);
      isDrawingRef.current = false;
      return;
    }

    // Freehand Pen or Eraser
    // Students can use any color pen EXCEPT RED! If student has red, force to electric blue
    const effectiveColor = (!isTeacher && (penColor === "#e03131" || penColor?.toLowerCase() === "red"))
      ? "#1971c2"
      : penColor;

    activeStrokeRef.current = {
      id: "stroke-" + Date.now() + "-" + Math.random().toString(36).substr(2, 4),
      type: "stroke",
      isEraser: penTool === "eraser",
      authorRole: isTeacher ? "teacher" : "student",
      isTeacherMark: Boolean(isTeacher),
      color: effectiveColor,
      size: penSize,
      points: [{ x: nx, y: ny }]
    };

    redrawAllStrokes(canvas, strokes, activeStrokeRef.current);
  };

  const handlePointerMove = (e) => {
    if (!penActive || !isDrawingRef.current || !activeStrokeRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

    const pts = activeStrokeRef.current.points;
    const lastPt = pts[pts.length - 1];
    const distSq = (nx - lastPt.x) ** 2 + (ny - lastPt.y) ** 2;
    if (distSq > 0.000004) {
      pts.push({ x: nx, y: ny });
      redrawAllStrokes(canvas, strokes, activeStrokeRef.current);
    }
  };

  const handlePointerUp = (e) => {
    if (!penActive || !isDrawingRef.current) return;
    isDrawingRef.current = false;

    const canvas = canvasRef.current;
    try {
      if (canvas && canvas.hasPointerCapture(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
    } catch (err) {}

    const completed = activeStrokeRef.current;
    activeStrokeRef.current = null;

    if (completed && completed.points && completed.points.length > 0) {
      if (onAddStroke) onAddStroke(pageId, completed);
    }
  };

  return (
    <canvas
      ref={canvasRef}
      className={`a4-pen-canvas ${penActive ? "pen-active" : "pen-idle"} tool-${penTool}`}
      id={`a4-pen-canvas-${pageId}`}
      data-page-id={pageId}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    />
  );
}

/**
 * Single A4 Page Sheet Component
 * Houses an isolated BlockNoteEditor instance inside a universal A4 styled paper container.
 */
function A4PageSheet({
  page,
  index,
  totalPages,
  docTitle,
  subjectName,
  onEditorCreated,
  onPageChange,
  onEditorActive,
  onDeletePage,
  onAddPageAfter,
  editable = true,
  uploadFile,
  strokes = [],
  penActive = false,
  penTool = "pen",
  penColor = "#1971c2",
  penSize = 3.5,
  isTeacher = false,
  onAddStroke,
  colorScheme = "light"
}) {
  const [editor, setEditor] = useState(null);
  const editorRef = useRef(null);

  useEffect(() => {
    let initialBlocks = undefined;
    if (page.blocks && Array.isArray(page.blocks) && page.blocks.length > 0) {
      initialBlocks = page.blocks;
    }

    const editorOptions = {
      schema: quillEditorSchema,
      initialContent: initialBlocks
    };

    const activeUploadFile = typeof uploadFile === "function" 
      ? uploadFile 
      : (typeof window !== "undefined" && typeof window.handleBlockNoteUploadFile === "function" 
          ? window.handleBlockNoteUploadFile 
          : null);

    if (activeUploadFile) {
      editorOptions.uploadFile = activeUploadFile;
    }

    const ed = BlockNoteEditor.create(editorOptions);

    setEditor(ed);
    editorRef.current = ed;
    onEditorCreated(page.id, ed);

    const unsubs = [];
    if (editable) {
      unsubs.push(
        ed.onChange(() => {
          onPageChange(page.id, ed);
          if (onEditorActive) onEditorActive(page.id, ed);
        })
      );

      if (typeof ed.onSelectionChange === "function") {
        unsubs.push(
          ed.onSelectionChange(() => {
            if (onEditorActive) onEditorActive(page.id, ed);
          })
        );
      }

      if (typeof ed.onFocusChange === "function") {
        unsubs.push(
          ed.onFocusChange((_ed, { focused }) => {
            if (focused && onEditorActive) onEditorActive(page.id, _ed);
          })
        );
      }
    }

    return () => {
      unsubs.forEach((fn) => {
        if (typeof fn === "function") fn();
      });
    };
  }, [page.id, editable]);

  const handleContainerActivate = () => {
    if (editor && onEditorActive) {
      onEditorActive(page.id, editor);
    }
  };

  return (
    <div
      className="a4-page-container"
      id={`a4-page-wrapper-${page.id}`}
      onFocusCapture={handleContainerActivate}
      onPointerDownCapture={handleContainerActivate}
    >
      {/* Individual A4 Universal Sheet */}
      <article className="a4-page-sheet" id={`a4-page-${page.id}`} data-page-id={page.id}>
        {/* Running Header */}
        <header className="a4-running-header">
          <div className="a4-header-left">
            <span className="a4-header-title">{docTitle || "Untitled Document"}</span>
            {subjectName && <span className="a4-header-sep">•</span>}
            {subjectName && <span className="a4-header-subject">{subjectName}</span>}
          </div>
          <div className="a4-header-right">
            {totalPages > 1 && editable && (
              <button
                type="button"
                className="a4-btn-remove-page"
                title="Delete this page"
                onClick={() => onDeletePage(page.id, index)}
              >
                <i className="fi fi-rr-trash"></i>
              </button>
            )}
          </div>
        </header>

        {/* Editor Body */}
        <div className="a4-page-body">
          {editor ? (
            <MantineBlockNoteView editor={editor} editable={editable} theme={colorScheme} slashMenu={false}>
              <SuggestionMenuController
                triggerCharacter="/"
                getItems={async (query) => filterSuggestionItems(getQuillSlashMenuItems(editor), query)}
              />
            </MantineBlockNoteView>
          ) : (
            <div className="a4-loading-placeholder">
              <i className="fi fi-rr-spinner fi-spin"></i> Loading A4 page canvas...
            </div>
          )}
        </div>

        {/* Running Footer */}
        <footer className="a4-running-footer">
          <div className="a4-footer-left">
            <span className="a4-watermark">Quill-Q • English Business</span>
          </div>
          <div className="a4-footer-right">
            <span>Page {index + 1} of {totalPages}</span>
          </div>
        </footer>

        {/* Annotation Canvas Overlay (only mounted when pen is active or strokes exist, saving mobile GPU RAM) */}
        {(penActive || (strokes && strokes.length > 0)) && (
          <PageAnnotationCanvas
            pageId={page.id}
            strokes={strokes}
            penActive={penActive}
            penTool={penTool}
            penColor={penColor}
            penSize={penSize}
            isTeacher={isTeacher}
            onAddStroke={onAddStroke}
          />
        )}
      </article>

      {/* Visual Page Break / Add Page Divider (Screen only) */}
      {editable && (
        <div className="a4-page-break-divider">
          <div className="a4-divider-line"></div>
          <button
            type="button"
            className="a4-btn-insert-page"
            onClick={() => onAddPageAfter(index)}
            title="Insert a new A4 page below"
          >
            <i className="fi fi-rr-plus"></i>
            <span>Insert Page Below</span>
          </button>
          <div className="a4-divider-line"></div>
        </div>
      )}
    </div>
  );
}

/**
 * Floating Multi-Selection Action Toolbar
 * Allows coloring, highlighting, and formatting multiple disjoint text selections at once.
 */
function MultiSelectToolbar({ selections = [], onApply, onClear }) {
  if (!selections || selections.length === 0) return null;

  return (
    <div className="multi-select-toolbar" role="toolbar" aria-label="Multi-Selection Formatting Controls">
      <div className="multi-select-badge" title="Hold Ctrl and select text to add more items">
        <i className="fi fi-rr-checkbox"></i>
        <span>{selections.length} Selected</span>
      </div>

      <div className="multi-select-sep"></div>

      {/* Highlight Color Swatches */}
      <span className="multi-select-label">Highlight:</span>
      <div className="multi-select-colors">
        <button
          type="button"
          className="ms-color-btn"
          style={{ background: "#fff3bf", borderColor: "#fab005" }}
          onClick={() => onApply({ backgroundColor: "yellow" })}
          title="Highlight Yellow"
        />
        <button
          type="button"
          className="ms-color-btn"
          style={{ background: "#d3f9d8", borderColor: "#40c057" }}
          onClick={() => onApply({ backgroundColor: "green" })}
          title="Highlight Green"
        />
        <button
          type="button"
          className="ms-color-btn"
          style={{ background: "#d0ebff", borderColor: "#228be6" }}
          onClick={() => onApply({ backgroundColor: "blue" })}
          title="Highlight Blue"
        />
        <button
          type="button"
          className="ms-color-btn"
          style={{ background: "#ffdeeb", borderColor: "#f06595" }}
          onClick={() => onApply({ backgroundColor: "pink" })}
          title="Highlight Pink"
        />
        <button
          type="button"
          className="ms-color-btn"
          style={{ background: "#ffe8cc", borderColor: "#fd7e14" }}
          onClick={() => onApply({ backgroundColor: "orange" })}
          title="Highlight Orange"
        />
        <button
          type="button"
          className="ms-color-btn"
          style={{ background: "#eebefa", borderColor: "#be4bdb" }}
          onClick={() => onApply({ backgroundColor: "purple" })}
          title="Highlight Purple"
        />
        <button
          type="button"
          className="ms-color-btn ms-clear-color"
          onClick={() => onApply({ backgroundColor: "default" })}
          title="Remove Highlight"
        >
          <i className="fi fi-rr-cross-small"></i>
        </button>
      </div>

      <div className="multi-select-sep"></div>

      {/* Text Ink Color Swatches */}
      <span className="multi-select-label">Ink:</span>
      <div className="multi-select-colors">
        <button
          type="button"
          className="ms-color-btn"
          style={{ background: "#e03131", borderColor: "#c92a2a" }}
          onClick={() => onApply({ textColor: "red" })}
          title="Red Text"
        />
        <button
          type="button"
          className="ms-color-btn"
          style={{ background: "#1971c2", borderColor: "#1864ab" }}
          onClick={() => onApply({ textColor: "blue" })}
          title="Blue Text"
        />
        <button
          type="button"
          className="ms-color-btn"
          style={{ background: "#2f9e44", borderColor: "#2b8a3e" }}
          onClick={() => onApply({ textColor: "green" })}
          title="Green Text"
        />
        <button
          type="button"
          className="ms-color-btn ms-clear-color"
          onClick={() => onApply({ textColor: "default" })}
          title="Reset Text Color"
        >
          <i className="fi fi-rr-cross-small"></i>
        </button>
      </div>

      <div className="multi-select-sep"></div>

      {/* Quick Formatting */}
      <button
        type="button"
        className="ms-action-btn"
        onClick={() => onApply({ bold: true })}
        title="Make all selected bold"
      >
        <i className="fi fi-rr-bold"></i>
      </button>
      <button
        type="button"
        className="ms-action-btn"
        onClick={() => onApply({ italic: true })}
        title="Make all selected italic"
      >
        <i className="fi fi-rr-italic"></i>
      </button>

      <div className="multi-select-sep"></div>

      <button
        type="button"
        className="ms-action-btn ms-btn-cancel"
        onClick={onClear}
        title="Clear multi-selection (Esc)"
      >
        <i className="fi fi-rr-cross"></i>
        <span>Clear</span>
      </button>
    </div>
  );
}

/**
 * Floating Quick Highlighter Toolbar
 * When active, selecting any text automatically highlights it with the chosen color.
 */
function HighlighterToolbar({ activeColor = "yellow", onSelectColor, onDone }) {
  const colors = [
    { id: "yellow", bg: "#fff3bf", border: "#fab005", label: "Yellow" },
    { id: "green", bg: "#d3f9d8", border: "#40c057", label: "Green" },
    { id: "blue", bg: "#d0ebff", border: "#228be6", label: "Blue" },
    { id: "pink", bg: "#ffdeeb", border: "#f06595", label: "Pink" },
    { id: "orange", bg: "#ffe8cc", border: "#fd7e14", label: "Orange" },
    { id: "purple", bg: "#eebefa", border: "#be4bdb", label: "Purple" }
  ];

  return (
    <div className="multi-select-toolbar highlighter-active-toolbar" role="toolbar" aria-label="Quick Highlighter Active">
      <div className="multi-select-badge" style={{ background: "#fff9db" }}>
        <i className="fi fi-rr-marker" style={{ color: "#f59f00" }}></i>
        <span>Highlighter Active</span>
      </div>

      <div className="multi-select-sep"></div>

      <div className="multi-select-colors">
        {colors.map((c) => (
          <button
            key={c.id}
            type="button"
            className={`ms-color-btn ${activeColor === c.id ? "active" : ""}`}
            style={{
              background: c.bg,
              borderColor: c.border,
              boxShadow: activeColor === c.id ? `0 0 0 2px #1a1816, 0 0 0 4px ${c.border}` : undefined,
              transform: activeColor === c.id ? "scale(1.18)" : undefined
            }}
            onClick={() => onSelectColor(c.id)}
            title={`Highlight in ${c.label}`}
          />
        ))}
      </div>

      <div className="multi-select-sep"></div>

      <button
        type="button"
        className="pen-btn-done"
        onClick={onDone}
        title="Finish Highlighting (Esc)"
      >
        <i className="fi fi-rr-check"></i>
        <span>Done</span>
      </button>
    </div>
  );
}

/**
 * Main Multi-Page BlockNote React Application
 * Features:
 * - Natural continuous stacked A4 pages
 * - Inline "+ Insert Page Below" button
 * - Clean right-side small page preview mini-map for instant navigation
 * - Unified JSON import/export across all pages
 * - Multi-selection support (Ctrl+select) and quick highlighter mode
 */
export function MultiPageBlockNoteApp({
  initialContent,
  initialAnnotations = null,
  docTitle: initialDocTitle = "",
  subjectName = "",
  onChange,
  onHistoryChange,
  onAnnotationsChange,
  onBridgeReady,
  editable = true,
  uploadFile,
  isTeacher = false
}) {
  const isDarkMode = useSystemDarkMode();
  const [docTitle, setDocTitle] = useState(initialDocTitle);

  useEffect(() => {
    if (initialDocTitle !== undefined) {
      setDocTitle(initialDocTitle);
    }
  }, [initialDocTitle]);

  // Extract initial annotations if present in initialContent or initialAnnotations prop
  const parseInitialAnnotations = () => {
    if (initialAnnotations && typeof initialAnnotations === "object") {
      return initialAnnotations;
    }
    if (initialContent) {
      try {
        const data = typeof initialContent === "string" ? JSON.parse(initialContent) : initialContent;
        if (data && typeof data === "object" && data.annotations) {
          return data.annotations;
        }
      } catch (e) {}
    }
    return {};
  };

  const [annotations, setAnnotations] = useState(parseInitialAnnotations);
  const annotationsRef = useRef(annotations);
  annotationsRef.current = annotations;

  // Handwriting Pen Drawing Tool State (Teacher Red for teachers, Electric Blue for students)
  const [penActive, setPenActive] = useState(false);
  const [penTool, setPenTool] = useState("pen"); // 'pen' | 'check' | 'cross' | 'star' | 'eraser'
  const [penColor, setPenColor] = useState(isTeacher ? "#e03131" : "#1971c2");
  const [penSize, setPenSize] = useState(3.5); // Medium stroke by default

  const penActiveRef = useRef(penActive);
  penActiveRef.current = penActive;
  const penToolRef = useRef(penTool);
  penToolRef.current = penTool;
  const penColorRef = useRef(penColor);
  penColorRef.current = penColor;
  const penSizeRef = useRef(penSize);
  penSizeRef.current = penSize;

  const penHistoryStackRef = useRef([]); // [{ pageId, stroke }]
  const penRedoStackRef = useRef([]); // [{ pageId, stroke }]

  // Multi-Selection State (Ctrl+Select to batch-color multiple selections)
  const [multiSelections, setMultiSelections] = useState([]);
  const multiSelectionsRef = useRef(multiSelections);
  multiSelectionsRef.current = multiSelections;

  // Quick Highlighter Mode (Instant one-swipe highlight)
  const [highlighterMode, setHighlighterMode] = useState(false);
  const highlighterModeRef = useRef(highlighterMode);
  highlighterModeRef.current = highlighterMode;
  const [highlighterColor, setHighlighterColor] = useState("yellow");
  const highlighterColorRef = useRef(highlighterColor);
  highlighterColorRef.current = highlighterColor;

  const updateCSSHighlights = (selections) => {
    if (typeof Highlight === "undefined" || !CSS.highlights) return;
    if (!selections || selections.length === 0) {
      CSS.highlights.delete("quill-multi-select");
      return;
    }
    try {
      const ranges = selections.map((s) => s.domRange).filter(Boolean);
      if (ranges.length > 0) {
        const h = new Highlight(...ranges);
        CSS.highlights.set("quill-multi-select", h);
      } else {
        CSS.highlights.delete("quill-multi-select");
      }
    } catch (e) {
      console.warn("Could not set CSS highlights:", e);
    }
  };

  const clearMultiSelections = useCallback(() => {
    setMultiSelections([]);
    multiSelectionsRef.current = [];
    if (typeof Highlight !== "undefined" && CSS.highlights) {
      CSS.highlights.delete("quill-multi-select");
    }
  }, []);

  const applyStyleToMultiSelections = useCallback((style) => {
    const current = multiSelectionsRef.current;
    if (!current || current.length === 0) return;

    const byEditor = new Map();
    for (const item of current) {
      if (!item.editor || !item.editor.prosemirrorView) continue;
      if (!byEditor.has(item.editor)) {
        byEditor.set(item.editor, []);
      }
      byEditor.get(item.editor).push(item);
    }

    let changedCount = 0;
    for (const [editor, items] of byEditor.entries()) {
      const view = editor.prosemirrorView;
      if (!view || !view.state) continue;
      const { schema } = view.state;
      let tr = view.state.tr;

      for (const item of items) {
        const from = Math.min(item.from, item.to);
        const to = Math.max(item.from, item.to);
        if (from >= to) continue;

        if (style.backgroundColor !== undefined) {
          if (style.backgroundColor === "default" || !style.backgroundColor) {
            if (schema.marks.backgroundColor) {
              tr = tr.removeMark(from, to, schema.marks.backgroundColor);
            }
          } else if (schema.marks.backgroundColor) {
            tr = tr.addMark(from, to, schema.marks.backgroundColor.create({ stringValue: style.backgroundColor }));
          }
        }

        if (style.textColor !== undefined) {
          if (style.textColor === "default" || !style.textColor) {
            if (schema.marks.textColor) {
              tr = tr.removeMark(from, to, schema.marks.textColor);
            }
          } else if (schema.marks.textColor) {
            tr = tr.addMark(from, to, schema.marks.textColor.create({ stringValue: style.textColor }));
          }
        }

        if (style.bold !== undefined && schema.marks.bold) {
          tr = style.bold ? tr.addMark(from, to, schema.marks.bold.create()) : tr.removeMark(from, to, schema.marks.bold);
        }

        if (style.italic !== undefined && schema.marks.italic) {
          tr = style.italic ? tr.addMark(from, to, schema.marks.italic.create()) : tr.removeMark(from, to, schema.marks.italic);
        }

        changedCount++;
      }

      if (tr.docChanged) {
        view.dispatch(tr);
      }
    }

    clearMultiSelections();
    if (typeof window.showToast === "function") {
      window.showToast(`Applied styling to ${changedCount} selections!`);
    }
  }, [clearMultiSelections]);

  const handleEditorRootMouseUp = useCallback((e) => {
    if (!editable) return;

    // 1. Quick Highlighter mode
    if (highlighterModeRef.current) {
      setTimeout(() => {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || !sel.rangeCount) return;

        const range = sel.getRangeAt(0);
        let targetEditor = null;
        for (const ed of editorsMapRef.current.values()) {
          if (ed?.prosemirrorView?.dom?.contains(range.commonAncestorContainer)) {
            targetEditor = ed;
            break;
          }
        }
        if (!targetEditor && lastActiveEditorRef.current) {
          targetEditor = lastActiveEditorRef.current;
        }

        if (targetEditor && targetEditor.prosemirrorView) {
          const { from, to } = targetEditor.prosemirrorView.state.selection;
          if (to > from) {
            const color = highlighterColorRef.current || "yellow";
            targetEditor.addStyles({ backgroundColor: color });
          }
        }
      }, 25);
      return;
    }

    // 2. Multi-Select with Ctrl or Cmd
    if (e.ctrlKey || e.metaKey) {
      setTimeout(() => {
        const sel = window.getSelection();
        if (!sel || sel.isCollapsed || !sel.rangeCount) return;

        const range = sel.getRangeAt(0);
        let targetEditor = null;
        let targetPageId = null;

        for (const [pId, ed] of editorsMapRef.current.entries()) {
          if (ed?.prosemirrorView?.dom?.contains(range.commonAncestorContainer)) {
            targetEditor = ed;
            targetPageId = pId;
            break;
          }
        }
        if (!targetEditor && lastActiveEditorRef.current) {
          targetEditor = lastActiveEditorRef.current;
          targetPageId = lastActivePageIdRef.current;
        }

        if (!targetEditor || !targetEditor.prosemirrorView) return;

        const { from, to } = targetEditor.prosemirrorView.state.selection;
        if (to <= from) return;

        const selectedText = targetEditor.prosemirrorView.state.doc.textBetween(from, to);
        if (!selectedText.trim()) return;

        const newSelItem = {
          id: "sel-" + Date.now() + "-" + Math.random().toString(36).substr(2, 4),
          pageId: targetPageId,
          editor: targetEditor,
          from,
          to,
          text: selectedText,
          domRange: range.cloneRange()
        };

        setMultiSelections((prev) => {
          const exists = prev.some(item => item.pageId === targetPageId && item.from === from && item.to === to);
          if (exists) return prev;
          const updated = [...prev, newSelItem];
          multiSelectionsRef.current = updated;
          updateCSSHighlights(updated);
          return updated;
        });

        if (typeof window.showToast === "function") {
          window.showToast("Selection added! Hold Ctrl to select more, or pick a color below.");
        }
      }, 25);
    }
  }, [editable]);

  // Escape key listener to dismiss multi-selection or highlighter
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        if (multiSelectionsRef.current.length > 0) {
          clearMultiSelections();
        } else if (highlighterModeRef.current) {
          setHighlighterMode(false);
          highlighterModeRef.current = false;
          const btn = document.getElementById("btn-highlighter-mode");
          if (btn) btn.classList.remove("active");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [clearMultiSelections]);

  // Normalize initial pages from input (supports legacy single-page JSON or multi-page structure)
  const parseInitialPages = () => {
    if (!initialContent) {
      return [{ id: "page-1", name: "Page 1", blocks: undefined }];
    }

    try {
      const data = typeof initialContent === "string" ? JSON.parse(initialContent) : initialContent;

      // Format A: Object with pages array
      if (data && typeof data === "object" && Array.isArray(data.pages) && data.pages.length > 0) {
        return data.pages.map((p, idx) => ({
          id: p.id || `page-${idx + 1}`,
          name: p.name || `Page ${idx + 1}`,
          blocks: p.blocks || p.content || undefined
        }));
      }

      // Format A2: Legacy array of page wrappers ([{ id, blocks: [...] }])
      if (
        Array.isArray(data) &&
        data.length > 0 &&
        data[0] &&
        !data[0].type &&
        Array.isArray(data[0].blocks)
      ) {
        return data.map((p, idx) => ({
          id: p.id || `page-${idx + 1}`,
          name: p.name || `Page ${idx + 1}`,
          blocks: p.blocks
        }));
      }

      // Format B: Array of blocks (legacy single page)
      if (Array.isArray(data) && data.length > 0) {
        return [{ id: "page-1", name: "Page 1", blocks: data }];
      }
    } catch (e) {
      console.warn("Could not parse initialContent for pages, starting fresh:", e);
    }

    return [{ id: "page-1", name: "Page 1", blocks: undefined }];
  };

  const [pages, setPages] = useState(parseInitialPages);
  const [visiblePageIndex, setVisiblePageIndex] = useState(0);
  const editorsMapRef = useRef(new Map());
  const pagesRef = useRef(pages);
  pagesRef.current = pages;

  // Active / focused editor tracking for unified Undo/Redo
  const lastActivePageIdRef = useRef(null);
  const lastActiveEditorRef = useRef(null);
  const historyListenerRef = useRef(null);
  const historyDebounceRef = useRef(null);

  // Track active page via IntersectionObserver
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const pageId = entry.target.getAttribute("data-page-id");
            const idx = pages.findIndex((p) => p.id === pageId);
            if (idx !== -1) {
              setVisiblePageIndex(idx);
            }
          }
        });
      },
      { threshold: 0.25 }
    );

    pages.forEach((p) => {
      const el = document.getElementById(`a4-page-${p.id}`);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [pages]);

  // Construct full payload combining all pages AND handwritten annotations
  const buildExportPayload = useCallback(() => {
    const currentPages = pagesRef.current;
    const pagesData = currentPages.map((p) => {
      const ed = editorsMapRef.current.get(p.id);
      return {
        id: p.id,
        name: p.name,
        blocks: ed ? ed.document : p.blocks || []
      };
    });

    const allBlocks = pagesData.flatMap((p) => p.blocks);
    const currentAnnotations = annotationsRef.current || {};

    return {
      version: 2,
      pageSize: "a4",
      pages: pagesData,
      allBlocks: allBlocks,
      annotations: currentAnnotations,
      jsonString: JSON.stringify({
        version: 2,
        pageSize: "a4",
        pages: pagesData,
        annotations: currentAnnotations
      })
    };
  }, []);

  // Determine currently active or best fallback editor
  const getTargetEditor = useCallback(() => {
    // 1. Check if any editor currently has DOM focus
    for (const [pageId, ed] of editorsMapRef.current.entries()) {
      try {
        if (ed?.prosemirrorView?.hasFocus && ed.prosemirrorView.hasFocus()) {
          lastActivePageIdRef.current = pageId;
          lastActiveEditorRef.current = ed;
          return { pageId, editor: ed };
        }
      } catch (e) {}
    }

    // 2. Check last active editor
    if (lastActivePageIdRef.current && editorsMapRef.current.has(lastActivePageIdRef.current)) {
      return {
        pageId: lastActivePageIdRef.current,
        editor: editorsMapRef.current.get(lastActivePageIdRef.current)
      };
    }

    // 3. Check visible page editor
    const currentPages = pagesRef.current;
    const visPage = currentPages[visiblePageIndex] || currentPages[0];
    if (visPage && editorsMapRef.current.has(visPage.id)) {
      return { pageId: visPage.id, editor: editorsMapRef.current.get(visPage.id) };
    }

    // 4. Fallback to first available editor
    const firstEntry = editorsMapRef.current.entries().next().value;
    if (firstEntry) {
      return { pageId: firstEntry[0], editor: firstEntry[1] };
    }

    return { pageId: null, editor: null };
  }, [visiblePageIndex]);

  // Query overall canUndo / canRedo capability across editors
  const queryHistoryStatus = useCallback(() => {
    if (!editable) {
      return { canUndo: false, canRedo: false };
    }

    const { editor: activeEd } = getTargetEditor();
    let canUndo = activeEd ? checkCanUndo(activeEd) : false;
    let canRedo = activeEd ? checkCanRedo(activeEd) : false;

    // If active editor cannot undo, check if ANY page has undoable history
    if (!canUndo) {
      for (const ed of editorsMapRef.current.values()) {
        if (checkCanUndo(ed)) {
          canUndo = true;
          break;
        }
      }
    }

    // If active editor cannot redo, check if ANY page has redoable history
    if (!canRedo) {
      for (const ed of editorsMapRef.current.values()) {
        if (checkCanRedo(ed)) {
          canRedo = true;
          break;
        }
      }
    }

    return { canUndo, canRedo };
  }, [editable, getTargetEditor]);

  // Notify listeners of history status changes (debounced)
  const notifyHistoryChange = useCallback(() => {
    if (historyDebounceRef.current) clearTimeout(historyDebounceRef.current);
    historyDebounceRef.current = setTimeout(() => {
      const status = queryHistoryStatus();
      if (typeof onHistoryChange === "function") {
        onHistoryChange(status);
      }
      if (typeof historyListenerRef.current === "function") {
        historyListenerRef.current(status);
      }
    }, 40);
  }, [queryHistoryStatus, onHistoryChange]);

  // Scroll to Page Helper
  const scrollToPage = useCallback((pageId) => {
    const el = document.getElementById(`a4-page-${pageId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  // Handle active editor selection / focus
  const handleEditorActive = useCallback((pageId, ed) => {
    if (pageId) lastActivePageIdRef.current = pageId;
    if (ed) lastActiveEditorRef.current = ed;
    notifyHistoryChange();
  }, [notifyHistoryChange]);

  // Register editor instance for a page
  const handleEditorCreated = useCallback((pageId, editor) => {
    editorsMapRef.current.set(pageId, editor);
    if (!lastActiveEditorRef.current) {
      lastActiveEditorRef.current = editor;
      lastActivePageIdRef.current = pageId;
    }
    notifyHistoryChange();
  }, [notifyHistoryChange]);

  // Handle page change (lightweight debounce)
  const debounceTimerRef = useRef(null);
  const handlePageChange = useCallback((pageId, ed) => {
    if (pageId) lastActivePageIdRef.current = pageId;
    if (ed) lastActiveEditorRef.current = ed;

    notifyHistoryChange();

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      if (onChange) {
        onChange(buildExportPayload());
      }
    }, 250);
  }, [onChange, buildExportPayload, notifyHistoryChange]);

  // Perform Undo across active page or multi-page stack
  const handleUndo = useCallback(() => {
    if (!editable) return false;
    const { pageId: activePageId, editor: activeEd } = getTargetEditor();

    // 1. Try currently active page editor if it can undo
    if (activeEd && checkCanUndo(activeEd)) {
      const ok = activeEd.undo();
      if (ok) {
        try { activeEd.focus(); } catch (e) {}
        notifyHistoryChange();
        if (onChange) onChange(buildExportPayload());
        return true;
      }
    }

    // 2. Otherwise scan other page editors that can undo
    for (const [pageId, ed] of editorsMapRef.current.entries()) {
      if (checkCanUndo(ed)) {
        const ok = ed.undo();
        if (ok) {
          lastActivePageIdRef.current = pageId;
          lastActiveEditorRef.current = ed;
          scrollToPage(pageId);
          try { ed.focus(); } catch (e) {}
          notifyHistoryChange();
          if (onChange) onChange(buildExportPayload());
          return true;
        }
      }
    }

    return false;
  }, [editable, getTargetEditor, notifyHistoryChange, onChange, buildExportPayload, scrollToPage]);

  // Perform Redo across active page or multi-page stack
  const handleRedo = useCallback(() => {
    if (!editable) return false;
    const { pageId: activePageId, editor: activeEd } = getTargetEditor();

    // 1. Try currently active page editor if it can redo
    if (activeEd && checkCanRedo(activeEd)) {
      const ok = activeEd.redo();
      if (ok) {
        try { activeEd.focus(); } catch (e) {}
        notifyHistoryChange();
        if (onChange) onChange(buildExportPayload());
        return true;
      }
    }

    // 2. Otherwise scan other page editors that can redo
    for (const [pageId, ed] of editorsMapRef.current.entries()) {
      if (checkCanRedo(ed)) {
        const ok = ed.redo();
        if (ok) {
          lastActivePageIdRef.current = pageId;
          lastActiveEditorRef.current = ed;
          scrollToPage(pageId);
          try { ed.focus(); } catch (e) {}
          notifyHistoryChange();
          if (onChange) onChange(buildExportPayload());
          return true;
        }
      }
    }

    return false;
  }, [editable, getTargetEditor, notifyHistoryChange, onChange, buildExportPayload, scrollToPage]);

  // Add new handwritten stroke
  const handleAddStroke = useCallback((pageId, stroke) => {
    // Tag stroke role
    stroke.authorRole = isTeacher ? "teacher" : "student";
    stroke.isTeacherMark = Boolean(isTeacher);

    // Safeguard: Students cannot use red ink or teacher stamps
    if (!isTeacher) {
      if (stroke.color === "#e03131" || stroke.color?.toLowerCase() === "red") {
        stroke.color = "#1971c2";
      }
      if (stroke.type === "stamp") {
        return;
      }
    }

    setAnnotations((prev) => {
      const currentList = prev[pageId] ? [...prev[pageId], stroke] : [stroke];
      const updated = { ...prev, [pageId]: currentList };
      annotationsRef.current = updated;

      penHistoryStackRef.current.push({ pageId, stroke });
      penRedoStackRef.current = [];

      if (onChange) onChange(buildExportPayload());
      if (onAnnotationsChange) onAnnotationsChange(updated);
      return updated;
    });
  }, [isTeacher, onChange, onAnnotationsChange, buildExportPayload]);

  // Undo last stroke (if student, only undos student strokes)
  const handleUndoPen = useCallback(() => {
    if (penHistoryStackRef.current.length === 0) return false;

    let targetIndex = -1;
    for (let i = penHistoryStackRef.current.length - 1; i >= 0; i--) {
      const item = penHistoryStackRef.current[i];
      if (isTeacher || (!item.stroke?.isTeacherMark && item.stroke?.authorRole !== "teacher")) {
        targetIndex = i;
        break;
      }
    }

    if (targetIndex === -1) return false;
    const [targetItem] = penHistoryStackRef.current.splice(targetIndex, 1);
    penRedoStackRef.current.push(targetItem);

    setAnnotations((prev) => {
      const currentList = prev[targetItem.pageId] || [];
      const updatedList = currentList.filter((s) => s.id !== targetItem.stroke.id);
      const updated = { ...prev, [targetItem.pageId]: updatedList };
      annotationsRef.current = updated;

      if (onChange) onChange(buildExportPayload());
      if (onAnnotationsChange) onAnnotationsChange(updated);
      return updated;
    });
    return true;
  }, [isTeacher, onChange, onAnnotationsChange, buildExportPayload]);

  // Redo last stroke
  const handleRedoPen = useCallback(() => {
    if (penRedoStackRef.current.length === 0) return false;
    const redoItem = penRedoStackRef.current.pop();
    penHistoryStackRef.current.push(redoItem);

    setAnnotations((prev) => {
      const currentList = prev[redoItem.pageId] || [];
      const updatedList = [...currentList, redoItem.stroke];
      const updated = { ...prev, [redoItem.pageId]: updatedList };
      annotationsRef.current = updated;

      if (onChange) onChange(buildExportPayload());
      if (onAnnotationsChange) onAnnotationsChange(updated);
      return updated;
    });
    return true;
  }, [onChange, onAnnotationsChange, buildExportPayload]);

  // Clear marks on a specific page (Students CANNOT erase teachers' marks!)
  const handleClearPagePen = useCallback((pageId) => {
    const targetId = pageId || lastActivePageIdRef.current || pagesRef.current[visiblePageIndex]?.id;
    if (!targetId) return;

    setAnnotations((prev) => {
      if (!prev[targetId] || prev[targetId].length === 0) return prev;

      // If student, preserve all teacher marks and only delete student strokes
      const updatedList = isTeacher
        ? []
        : prev[targetId].filter((s) => s.isTeacherMark || s.authorRole === "teacher");

      const updated = { ...prev, [targetId]: updatedList };
      annotationsRef.current = updated;

      if (onChange) onChange(buildExportPayload());
      if (onAnnotationsChange) onAnnotationsChange(updated);
      return updated;
    });
  }, [isTeacher, visiblePageIndex, onChange, onAnnotationsChange, buildExportPayload]);

  // Add Page After Index
  const handleAddPageAfter = useCallback((index) => {
    const newId = `page-${Date.now()}`;
    setPages((prev) => {
      const copy = [...prev];
      copy.splice(index + 1, 0, {
        id: newId,
        name: `Page ${copy.length + 1}`,
        blocks: undefined
      });

      // Update names sequentially
      const renamed = copy.map((p, i) => ({ ...p, name: `Page ${i + 1}` }));
      pagesRef.current = renamed;

      setTimeout(() => {
        if (onChange) onChange(buildExportPayload());
        notifyHistoryChange();
        // Scroll to the newly added page
        const el = document.getElementById(`a4-page-${newId}`);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);

      return renamed;
    });
  }, [onChange, buildExportPayload, notifyHistoryChange]);

  // Delete Page
  const handleDeletePage = useCallback(async (pageId, index) => {
    if (pages.length <= 1) return;

    let confirmed = false;
    if (typeof window.showCustomConfirm === "function") {
      confirmed = await window.showCustomConfirm(
        `Are you sure you want to delete Page ${index + 1}? All content on this page will be permanently removed.`,
        `Delete Page ${index + 1}?`,
        '<i class="fi fi-rr-trash"></i>',
        "Delete Page",
        "Keep Page",
        true
      );
    } else {
      confirmed = window.confirm(`Are you sure you want to delete Page ${index + 1}? This cannot be undone.`);
    }

    if (!confirmed) return;

    editorsMapRef.current.delete(pageId);
    if (lastActivePageIdRef.current === pageId) {
      lastActivePageIdRef.current = null;
      lastActiveEditorRef.current = null;
    }

    setPages((prev) => {
      const filtered = prev.filter((p) => p.id !== pageId);
      const renamed = filtered.map((p, i) => ({ ...p, name: `Page ${i + 1}` }));
      pagesRef.current = renamed;

      setTimeout(() => {
        if (onChange) onChange(buildExportPayload());
        notifyHistoryChange();
      }, 80);

      return renamed;
    });
  }, [pages.length, onChange, buildExportPayload, notifyHistoryChange]);

  // Expose bridge methods to Vanilla JS
  useEffect(() => {
    if (onBridgeReady) {
      onBridgeReady({
        getPages: () => buildExportPayload().pages,
        getAllBlocks: () => buildExportPayload().allBlocks,
        getJSON: () => buildExportPayload().allBlocks,
        getJSONString: () => buildExportPayload().jsonString,
        setDocTitle: (newTitle) => setDocTitle(newTitle),
        getMarkdown: async () => {
          const parts = [];
          const currentPages = pagesRef.current;
          for (let i = 0; i < currentPages.length; i++) {
            const p = currentPages[i];
            const ed = editorsMapRef.current.get(p.id);
            if (ed) {
              const md = await ed.blocksToMarkdownLossy();
              parts.push(`<!-- Page ${i + 1} -->\n${md}`);
            }
          }
          return parts.join("\n\n---\n\n");
        },
        getHTML: async () => {
          const parts = [];
          const currentPages = pagesRef.current;
          for (let i = 0; i < currentPages.length; i++) {
            const p = currentPages[i];
            const ed = editorsMapRef.current.get(p.id);
            if (ed) {
              const html = await ed.blocksToHTMLLossy();
              parts.push(`<div class="a4-page-sheet" data-page="${i + 1}">\n${html}\n</div>`);
            }
          }
          return parts.join("\n\n");
        },
        addPage: () => handleAddPageAfter(pages.length - 1),
        scrollToPage: (index) => {
          if (pages[index]) {
            scrollToPage(pages[index].id);
          }
        },
        undo: handleUndo,
        redo: handleRedo,
        canUndo: () => queryHistoryStatus().canUndo,
        canRedo: () => queryHistoryStatus().canRedo,
        onHistoryChange: (cb) => {
          historyListenerRef.current = cb;
          if (typeof cb === "function") cb(queryHistoryStatus());
        },
        checkHistory: notifyHistoryChange,

        // Teacher Pen Bridge API
        getAnnotations: () => annotationsRef.current || {},
        setAnnotations: (newAnn) => {
          setAnnotations(newAnn || {});
          annotationsRef.current = newAnn || {};
        },
        setPenMode: (active) => {
          const val = Boolean(active);
          setPenActive(val);
          penActiveRef.current = val;
        },
        getPenMode: () => Boolean(penActiveRef.current),
        setPenTool: (tool) => {
          if (!isTeacher && (tool === "star" || tool === "check" || tool === "cross")) {
            tool = "pen";
          }
          setPenTool(tool);
          penToolRef.current = tool;
        },
        getPenTool: () => penToolRef.current || "pen",
        setPenColor: (color) => {
          if (!isTeacher && (color === "#e03131" || color?.toLowerCase() === "red")) {
            color = "#1971c2";
          }
          setPenColor(color);
          penColorRef.current = color;
        },
        getPenColor: () => penColorRef.current || (isTeacher ? "#e03131" : "#1971c2"),
        setPenSize: (size) => {
          const num = Number(size) || 3.5;
          setPenSize(num);
          penSizeRef.current = num;
        },
        getPenSize: () => penSizeRef.current || 3.5,
        undoPen: handleUndoPen,
        redoPen: handleRedoPen,
        clearPagePen: handleClearPagePen,

        // Multi-Selection & Quick Highlighter Bridge API
        getMultiSelections: () => multiSelectionsRef.current,
        clearMultiSelections: clearMultiSelections,
        applyMultiStyle: applyStyleToMultiSelections,
        setHighlighterMode: (active, color = null) => {
          const next = Boolean(active);
          setHighlighterMode(next);
          highlighterModeRef.current = next;
          if (color) {
            setHighlighterColor(color);
            highlighterColorRef.current = color;
          }
          return next;
        },
        toggleHighlighterMode: (color = null) => {
          const next = !highlighterModeRef.current;
          setHighlighterMode(next);
          highlighterModeRef.current = next;
          if (color) {
            setHighlighterColor(color);
            highlighterColorRef.current = color;
          }
          return next;
        },
        getHighlighterMode: () => Boolean(highlighterModeRef.current),
        getHighlighterColor: () => highlighterColorRef.current || "yellow"
      });
    }
  }, [
    pages,
    onBridgeReady,
    handleAddPageAfter,
    buildExportPayload,
    scrollToPage,
    handleUndo,
    handleRedo,
    queryHistoryStatus,
    notifyHistoryChange,
    penActive,
    handleUndoPen,
    handleRedoPen,
    handleClearPagePen,
    clearMultiSelections,
    applyStyleToMultiSelections,
    isTeacher
  ]);

  return (
    <div
      className={`multipage-editor-root ${highlighterMode ? "highlighter-mode-active" : ""}`}
      onMouseUp={handleEditorRootMouseUp}
    >
      {/* Small Right-Side Page Preview Rail */}
      <aside className="a4-right-page-rail" aria-label="Page navigation preview">
        <div className="a4-rail-track">
          {pages.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              className={`a4-rail-thumb ${visiblePageIndex === idx ? "active" : ""}`}
              onClick={() => scrollToPage(p.id)}
              title={`Page ${idx + 1}`}
            >
              <div className="a4-rail-thumb-sheet">
                <span className="a4-rail-thumb-num">{idx + 1}</span>
                <div className="a4-rail-thumb-lines">
                  <div className="a4-rail-thumb-line line-1"></div>
                  <div className="a4-rail-thumb-line line-2"></div>
                </div>
              </div>
            </button>
          ))}

          {/* Miniature Add Page Button in Rail */}
          {editable && (
            <button
              type="button"
              className="a4-rail-add-btn"
              onClick={() => handleAddPageAfter(pages.length - 1)}
              title="Add Page"
            >
              <i className="fi fi-rr-plus"></i>
            </button>
          )}
        </div>
      </aside>

      {/* Pages Canvas Area: Natural continuous stacked pages */}
      <div className="a4-pages-canvas mode-stacked">
        {pages.map((page, index) => (
          <A4PageSheet
            key={page.id}
            page={page}
            index={index}
            totalPages={pages.length}
            docTitle={docTitle}
            subjectName={subjectName}
            onEditorCreated={handleEditorCreated}
            onPageChange={handlePageChange}
            onEditorActive={handleEditorActive}
            onDeletePage={handleDeletePage}
            onAddPageAfter={handleAddPageAfter}
            editable={editable}
            uploadFile={uploadFile}
            strokes={annotations[page.id] || []}
            penActive={penActive}
            penTool={penTool}
            penColor={penColor}
            penSize={penSize}
            isTeacher={isTeacher}
            onAddStroke={handleAddStroke}
            colorScheme={isDarkMode ? "dark" : "light"}
          />
        ))}
      </div>

      {/* Floating Multi-Selection Action Toolbar (Ctrl+Select) */}
      {multiSelections.length > 0 && (
        <MultiSelectToolbar
          selections={multiSelections}
          onApply={applyStyleToMultiSelections}
          onClear={clearMultiSelections}
        />
      )}

      {/* Floating Quick Highlighter Toolbar */}
      {highlighterMode && multiSelections.length === 0 && (
        <HighlighterToolbar
          activeColor={highlighterColor}
          onSelectColor={(c) => {
            setHighlighterColor(c);
            highlighterColorRef.current = c;
          }}
          onDone={() => {
            setHighlighterMode(false);
            highlighterModeRef.current = false;
            const btn = document.getElementById("btn-highlighter-mode");
            if (btn) btn.classList.remove("active");
          }}
        />
      )}
    </div>
  );
}

class EditorErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMsg: "" };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, errorMsg: error ? error.message : "Render error" };
  }
  componentDidCatch(error, info) {
    console.error("BlockNote Editor ErrorBoundary:", error, info);
  }
  render() {
    if (this.state.hasError) {
      return React.createElement(
        "div",
        {
          style: {
            maxWidth: "520px",
            margin: "32px auto",
            padding: "28px 22px",
            background: "#fff",
            border: "2.5px solid #1a1816",
            borderRadius: "16px",
            boxShadow: "4px 5px 0 #1a1816",
            textAlign: "center",
            fontFamily: "Outfit, sans-serif"
          }
        },
        React.createElement("h3", { style: { margin: "0 0 8px", color: "#1a1816" } }, "Document failed to render"),
        React.createElement("p", { style: { margin: "0 0 16px", color: "#5c544b", fontSize: "0.92rem" } }, this.state.errorMsg),
        React.createElement(
          "button",
          {
            type: "button",
            onClick: () => window.location.reload(),
            style: {
              padding: "10px 20px",
              background: "#f6cf7c",
              border: "2px solid #1a1816",
              borderRadius: "12px",
              boxShadow: "2px 3px 0 #1a1816",
              fontWeight: 700,
              cursor: "pointer"
            }
          },
          "Reload Page"
        )
      );
    }
    return this.props.children;
  }
}

// Global Mount Hook for Vanilla JS / DOM integration
if (typeof window !== "undefined") {
  window.MultiPageBlockNoteApp = MultiPageBlockNoteApp;
  window.renderMultiPageBlockNote = function (container, props = {}) {
    let bridgeRef = null;
    let currentProps = { ...props };

    const root = ReactDOM.createRoot(container);

    function renderApp() {
      root.render(
        React.createElement(
          EditorErrorBoundary,
          null,
          React.createElement(MultiPageBlockNoteApp, {
            ...currentProps,
            onBridgeReady: (bridge) => {
              bridgeRef = bridge;
              if (currentProps.onBridgeReady) currentProps.onBridgeReady(bridge);
            }
          })
        )
      );
    }

    renderApp();

    return {
      root,
      getBridge: () => bridgeRef,
      getPages: () => (bridgeRef ? bridgeRef.getPages() : []),
      getAllBlocks: () => (bridgeRef ? bridgeRef.getAllBlocks() : []),
      getJSON: () => (bridgeRef ? bridgeRef.getAllBlocks() : []),
      getJSONString: () => (bridgeRef ? bridgeRef.getJSONString() : "{}"),
      getMarkdown: async () => (bridgeRef ? await bridgeRef.getMarkdown() : ""),
      getHTML: async () => (bridgeRef ? await bridgeRef.getHTML() : ""),
      addPage: () => bridgeRef && bridgeRef.addPage(),
      scrollToPage: (idx) => bridgeRef && bridgeRef.scrollToPage(idx),
      undo: () => bridgeRef && bridgeRef.undo(),
      redo: () => bridgeRef && bridgeRef.redo(),
      canUndo: () => (bridgeRef ? bridgeRef.canUndo() : false),
      canRedo: () => (bridgeRef ? bridgeRef.canRedo() : false),
      onHistoryChange: (cb) => bridgeRef && bridgeRef.onHistoryChange(cb),
      setDocTitle: (title) => {
        if (bridgeRef && bridgeRef.setDocTitle) {
          bridgeRef.setDocTitle(title);
        } else {
          currentProps.docTitle = title;
          renderApp();
        }
      },
      updateProps: (newProps) => {
        currentProps = { ...currentProps, ...newProps };
        renderApp();
      },

      // Teacher Pen methods
      getAnnotations: () => (bridgeRef ? bridgeRef.getAnnotations() : {}),
      setAnnotations: (ann) => bridgeRef && bridgeRef.setAnnotations(ann),
      setPenMode: (active) => bridgeRef && bridgeRef.setPenMode(active),
      getPenMode: () => (bridgeRef ? bridgeRef.getPenMode() : false),
      setPenTool: (tool) => bridgeRef && bridgeRef.setPenTool(tool),
      setPenColor: (color) => bridgeRef && bridgeRef.setPenColor(color),
      setPenSize: (size) => bridgeRef && bridgeRef.setPenSize(size),
      undoPen: () => bridgeRef && bridgeRef.undoPen(),
      redoPen: () => bridgeRef && bridgeRef.redoPen(),
      clearPagePen: (pageId) => bridgeRef && bridgeRef.clearPagePen(pageId)
    };
  };
  window.renderBlockNoteReact = window.renderMultiPageBlockNote;
}

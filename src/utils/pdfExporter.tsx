import { createRoot } from 'react-dom/client';
import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import { MathText } from '../components/MathText';
import StepNoteBilingual from '../components/StepNoteBilingual';
import { GeometryFigure } from '../components/GeometryFigure';
import { inferGeometryDiagram } from './geometryMatcher';
import {
  normalizeQuestionPartLabel,
  stripLeadingQuestionPartPrefix,
} from './exerciseHelpers';
import type { MathSolution } from '../types/math';

const A4_WIDTH_MM = 210;
const A4_HEIGHT_MM = 297;
const MARGIN_MM = 12;
const CONTENT_WIDTH_MM = A4_WIDTH_MM - MARGIN_MM * 2;
const CONTENT_HEIGHT_MM = A4_HEIGHT_MM - MARGIN_MM * 2;
const RENDER_WIDTH_PX = 794;

function buildPdfFileName(problems: MathSolution[]): string {
  const raw = problems[0]?.topic || problems[0]?.question || 'digi_mbs_solved_sheet';
  const cleaned = raw
    .replace(/[^a-z0-9]+/gi, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 42);
  return `${cleaned || 'digi_mbs_solved_sheet'}.pdf`;
}

function PdfSheetContent({ problems }: { problems: MathSolution[] }) {
  const dateText = new Date().toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div
      style={{
        width: `${RENDER_WIDTH_PX}px`,
        backgroundColor: '#ffffff',
        color: '#1e293b',
        fontFamily: "'DM Sans', system-ui, -apple-system, sans-serif",
        padding: '24px 28px',
        boxSizing: 'border-box',
      }}
    >
      {/* Header block */}
      <div
        data-pdf-block="header"
        style={{
          borderBottom: '2.5px solid #185abd',
          paddingBottom: '12px',
          marginBottom: '18px',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: '16px',
        }}
      >
        <div>
          <div
            style={{
              fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
              fontSize: '20px',
              fontWeight: 800,
              color: '#185abd',
              lineHeight: 1.2,
            }}
          >
            Digi-MBS
          </div>
          <div
            style={{
              fontSize: '13px',
              fontWeight: 600,
              color: '#334155',
              marginTop: '3px',
            }}
          >
            Solved Questions Sheet ({problems.length}{' '}
            {problems.length === 1 ? 'Question' : 'Questions'})
          </div>
        </div>
        <div
          style={{
            fontSize: '11px',
            fontWeight: 500,
            color: '#64748b',
            whiteSpace: 'nowrap',
          }}
        >
          {dateText}
        </div>
      </div>

      {/* Individual question blocks */}
      {problems.map((prob, idx) => {
        const prevExercise = idx > 0 ? (problems[idx - 1].exercise || '').trim() : '';
        const thisExercise = (prob.exercise || '').trim();
        const showExerciseHeader = Boolean(thisExercise && thisExercise !== prevExercise);
        const fig = inferGeometryDiagram(prob);
        const questionText =
          prob.kind === 'topic'
            ? prob.question.replace(/^(?:for\s+example|example|ex|e\.g\.)\s*[:\-–]?\s*/i, '')
            : prob.question;

        return (
          <div
            key={`pdf-q-${idx}`}
            data-pdf-block={`q-${idx}`}
            style={{
              marginBottom: '18px',
              paddingBottom: '14px',
              borderBottom: idx < problems.length - 1 ? '1px dashed #cbd5e1' : 'none',
              backgroundColor: '#ffffff',
            }}
          >
            {showExerciseHeader && (
              <div
                style={{
                  backgroundColor: '#185abd',
                  color: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 700,
                  padding: '6px 12px',
                  borderRadius: '6px',
                  marginBottom: '10px',
                }}
              >
                {thisExercise}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '8px',
                flexWrap: 'wrap',
              }}
            >
              <span
                style={{
                  backgroundColor: '#185abd',
                  color: '#ffffff',
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '2px 8px',
                  borderRadius: '5px',
                  whiteSpace: 'nowrap',
                }}
              >
                {normalizeQuestionPartLabel(prob.questionNumber, idx)}
              </span>
              <span style={{ fontSize: '12px', fontWeight: 600, color: '#475569' }}>
                {prob.topic}
              </span>
            </div>

            {(prob.definition || prob.explanation || prob.keyFormula) && (
              <div
                style={{
                  backgroundColor: '#f3f6fb',
                  border: '1px solid #c7d7ef',
                  borderRadius: '6px',
                  padding: '10px 12px',
                  marginBottom: '10px',
                  fontSize: '12.5px',
                  lineHeight: 1.65,
                  color: '#1e293b',
                }}
              >
                {prob.definition && (
                  <div style={{ marginBottom: '4px' }}>
                    <strong style={{ color: '#1e3a8a' }}>Definition: </strong>
                    <MathText text={prob.definition} />
                  </div>
                )}
                {prob.explanation && (
                  <div style={{ marginBottom: '4px' }}>
                    <strong style={{ color: '#1e3a8a' }}>Easy Way to Understand: </strong>
                    <MathText text={prob.explanation} />
                  </div>
                )}
                {prob.keyFormula && (
                  <div style={{ fontWeight: 600, paddingTop: '2px' }}>
                    <strong style={{ color: '#1e3a8a' }}>Key Formula: </strong>
                    <MathText text={prob.keyFormula} />
                  </div>
                )}
              </div>
            )}

            <div
              style={{
                fontSize: '16px',
                fontWeight: 600,
                color: '#0f172a',
                lineHeight: 1.85,
                marginBottom: '10px',
                borderBottom: '2px solid #185abd',
                paddingBottom: '6px',
              }}
            >
              <span style={{ fontFamily: "'DM Sans', sans-serif", fontWeight: 700, marginRight: '6px', fontSize: '14px', color: '#334155' }}>
                {prob.kind === 'topic' ? 'Easy Example:' : normalizeQuestionPartLabel(prob.questionNumber, idx)}
              </span>
              <MathText
                text={
                  prob.kind === 'topic'
                    ? questionText
                    : stripLeadingQuestionPartPrefix(prob.questionNumber, questionText, idx)
                }
              />
            </div>

            {fig && (
              <div
                style={{
                  border: '1px solid #e2e8f0',
                  borderRadius: '6px',
                  padding: '10px',
                  marginBottom: '10px',
                  display: 'flex',
                  justifyContent: 'center',
                  backgroundColor: '#ffffff',
                }}
              >
                <GeometryFigure spec={fig} theme="whiteboard" />
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingLeft: '8px', marginBottom: '10px' }}>
              {prob.steps.map((step, sIdx) => (
                <div
                  key={`pdf-q-${idx}-s-${sIdx}`}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1.25fr 1fr',
                    gap: '16px',
                    alignItems: 'center',
                    padding: '4px 6px',
                    backgroundColor: sIdx === prob.steps.length - 1 ? '#f8fafc' : 'transparent',
                    borderRadius: '4px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '15.5px',
                      fontWeight: 600,
                      color: '#0f172a',
                      lineHeight: 1.8,
                      wordBreak: 'break-word',
                    }}
                  >
                    {step.lhs ? (
                      <>
                        <span style={{ minWidth: '58px', textAlign: 'right' }}>
                          <MathText text={step.lhs} />
                        </span>
                        {step.op && (
                          <span style={{ color: '#185abd', minWidth: '18px', textAlign: 'center' }}>
                            {step.op}
                          </span>
                        )}
                        <span style={{ flex: 1 }}>
                          <MathText text={step.rhs} />
                        </span>
                      </>
                    ) : (
                      <>
                        {step.op && (
                          <span style={{ color: '#185abd', minWidth: '18px', textAlign: 'center' }}>
                            {step.op}
                          </span>
                        )}
                        <span style={{ flex: 1 }}>
                          <MathText text={step.rhs} />
                        </span>
                      </>
                    )}
                  </div>
                  <StepNoteBilingual
                    step={step}
                    compact
                    className="text-[12px]"
                    style={{
                      fontSize: '12px',
                      color: '#475569',
                      lineHeight: 1.5,
                    }}
                  />
                </div>
              ))}
            </div>

            <div
              style={{
                display: 'inline-block',
                backgroundColor: '#f0fdf4',
                border: '1.5px solid #14532d',
                borderRadius: '8px',
                padding: '6px 14px',
                fontSize: '15.5px',
                fontWeight: 700,
                color: '#14532d',
                lineHeight: 1.75,
              }}
            >
              <span style={{ fontFamily: "'DM Sans', sans-serif", fontSize: '12px', marginRight: '8px', color: '#14532d' }}>
                Final Answer:
              </span>
              <MathText text={prob.answer} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function appendCanvasSlice(
  pdf: jsPDF,
  sourceCanvas: HTMLCanvasElement,
  sliceY: number,
  sliceHeightPx: number,
  destY: number,
) {
  const sliceCanvas = document.createElement('canvas');
  sliceCanvas.width = sourceCanvas.width;
  sliceCanvas.height = Math.max(1, Math.round(sliceHeightPx));
  const ctx = sliceCanvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, sliceCanvas.width, sliceCanvas.height);
  ctx.drawImage(
    sourceCanvas,
    0,
    sliceY,
    sourceCanvas.width,
    sliceHeightPx,
    0,
    0,
    sliceCanvas.width,
    sliceHeightPx,
  );
  const imgHeightMm = (sliceCanvas.height / sliceCanvas.width) * CONTENT_WIDTH_MM;
  pdf.addImage(sliceCanvas.toDataURL('image/png'), 'PNG', MARGIN_MM, destY, CONTENT_WIDTH_MM, imgHeightMm);
}

export async function downloadSolvedSheetPdf(problems: MathSolution[]): Promise<string> {
  if (!problems.length) {
    throw new Error('No solved questions available to export.');
  }

  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.position = 'fixed';
  host.style.left = '-10000px';
  host.style.top = '0';
  host.style.width = `${RENDER_WIDTH_PX}px`;
  host.style.backgroundColor = '#ffffff';
  host.style.zIndex = '-1';
  host.style.pointerEvents = 'none';
  document.body.appendChild(host);

  const root = createRoot(host);
  try {
    root.render(<PdfSheetContent problems={problems} />);

    // Wait for React flush and web fonts so textbook math glyphs render crisply
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    if (document.fonts?.ready) {
      await document.fonts.ready;
    }

    const blocks = Array.from(host.querySelectorAll<HTMLElement>('[data-pdf-block]'));
    if (blocks.length === 0) {
      throw new Error('Could not prepare worksheet content for PDF.');
    }

    const pdf = new jsPDF({
      orientation: 'p',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    let cursorY = MARGIN_MM;
    const blockGapMm = 2;

    for (const block of blocks) {
      const canvas = await html2canvas(block, {
        scale: 2,
        backgroundColor: '#ffffff',
        useCORS: true,
        logging: false,
      });

      const blockHeightMm = (canvas.height / canvas.width) * CONTENT_WIDTH_MM;
      const remainingMm = MARGIN_MM + CONTENT_HEIGHT_MM - cursorY;

      if (blockHeightMm <= CONTENT_HEIGHT_MM) {
        if (cursorY > MARGIN_MM && blockHeightMm > remainingMm) {
          pdf.addPage();
          cursorY = MARGIN_MM;
        }
        pdf.addImage(canvas.toDataURL('image/png'), 'PNG', MARGIN_MM, cursorY, CONTENT_WIDTH_MM, blockHeightMm);
        cursorY += blockHeightMm + blockGapMm;
      } else {
        // Very tall single question: slice cleanly across pages
        const pxPerMm = canvas.width / CONTENT_WIDTH_MM;
        let offsetPx = 0;
        while (offsetPx < canvas.height) {
          const availMm = MARGIN_MM + CONTENT_HEIGHT_MM - cursorY;
          if (availMm < 20) {
            pdf.addPage();
            cursorY = MARGIN_MM;
            continue;
          }
          const sliceHeightPx = Math.min(canvas.height - offsetPx, availMm * pxPerMm);
          appendCanvasSlice(pdf, canvas, offsetPx, sliceHeightPx, cursorY);
          const usedMm = sliceHeightPx / pxPerMm;
          offsetPx += sliceHeightPx;
          cursorY += usedMm;
          if (offsetPx < canvas.height) {
            pdf.addPage();
            cursorY = MARGIN_MM;
          }
        }
        cursorY += blockGapMm;
      }
    }

    const fileName = buildPdfFileName(problems);
    pdf.save(fileName);
    return fileName;
  } finally {
    root.unmount();
    if (host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }
}

import { jsPDF } from 'jspdf';

// PDF Export Generator for Project Reports
/**
 * Sanitizes any raw string into clean, printable Latin-1/ASCII characters.
 * Completely removes emojis, Dingbats, and unrenderable unicode characters
 * that cause encoding corruption (%Æ, Ø>Ý) in standard PDF Helvetica fonts.
 */
function sanitizeText(str) {
  if (!str) return '';
  let s = String(str);

  // Strip emojis, variation selectors, and dingbats
  s = s.replace(/[\u{1F000}-\u{1FAFF}]/gu, '');
  s = s.replace(/[\u{2600}-\u{27BF}]/gu, '');
  s = s.replace(/[\u{FE00}-\u{FE0F}]/gu, '');

  // Convert common unicode symbols to clean ASCII equivalents
  s = s.replace(/[•●■◆▪]/g, '-');
  s = s.replace(/[✓✔]/g, '[X]');
  s = s.replace(/[✗✘]/g, '[ ]');
  s = s.replace(/[“”]/g, '"');
  s = s.replace(/[‘’]/g, "'");
  s = s.replace(/[—–]/g, '-');
  s = s.replace(/…/g, '...');
  s = s.replace(/[→⇒]/g, '->');
  s = s.replace(/[←⇐]/g, '<-');
  s = s.replace(/\t/g, '    ');

  // Strip anything outside standard printable ASCII / Latin-1
  s = s.replace(/[^\x20-\x7E\xA0-\xFF\n\r]/g, '');

  return s.trim();
}

/**
 * Parses raw project activity/execution notes into structured entries
 * with clean type, title, date, and description.
 */
function parseNote(rawNote) {
  const clean = sanitizeText(rawNote);
  if (!clean) return null;

  // Match: AI Executed Task 'Task Name' on YYYY-MM-DD HH:MM: details
  const executedMatch = clean.match(/AI Executed Task\s*['"]([^'"]+)['"]\s*on\s*([0-9-]+\s+[0-9:]+)(.*)/i);
  if (executedMatch) {
    const taskTitle = executedMatch[1].trim();
    const timestamp = executedMatch[2].trim();
    const rest = (executedMatch[3] || '').replace(/^:\s*/, '').trim();
    const detail = rest.replace(/^MJ Execution Plan Completed:?\s*/i, '').trim();
    return {
      category: 'TASK EXECUTION',
      categoryColor: [79, 70, 229], // Indigo
      title: taskTitle,
      date: timestamp,
      detail: detail || 'Executed successfully by autonomous task runner.'
    };
  }

  // Match: AI Action Plan generated on YYYY-MM-DD HH:MM: details
  const planMatch = clean.match(/AI Action Plan\s*(?:generated\s*)?on\s*([0-9-]+\s+[0-9:]+)(.*)/i);
  if (planMatch) {
    const timestamp = planMatch[1].trim();
    const rest = (planMatch[2] || '').replace(/^:\s*/, '').trim();
    return {
      category: 'ACTION PLAN',
      categoryColor: [16, 185, 129], // Emerald
      title: 'Autonomous Plan Generated',
      date: timestamp,
      detail: rest || 'Structured project roadmap and milestones established.'
    };
  }

  // Generic meeting/project note
  return {
    category: 'PROJECT NOTE',
    categoryColor: [100, 116, 139], // Slate
    title: '',
    date: '',
    detail: clean
  };
}

/**
 * Generates and downloads an executive-ready, professional PDF report for a project.
 * @param {Object} project - The project data object.
 * @param {Array} [customTasks] - Optional task list override (e.g. from state).
 */
export function exportProjectToPdf(project, customTasks = null) {
  if (!project) return;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  const pageWidth = 210;
  const pageHeight = 297;
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  // Safe page space helper
  const ensureSpace = (neededHeight = 10) => {
    if (y + neededHeight > pageHeight - 18) {
      doc.addPage();
      y = 18;
      // Subtle top header rule on subsequent pages
      doc.setDrawColor(226, 232, 240);
      doc.line(margin, y - 4, pageWidth - margin, y - 4);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text(sanitizeText(project.name || 'Project Report'), margin, y - 6);
      doc.text('PROJECT EXECUTIVE REPORT', pageWidth - margin, y - 6, { align: 'right' });
    }
  };

  // 1. Top Decorative Brand Accent
  doc.setFillColor(79, 70, 229); // Primary Indigo (#4F46E5)
  doc.rect(margin, y, contentWidth, 3, 'F');
  y += 9;

  // 2. Organization / Subtitle Tag
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(79, 70, 229);
  doc.text('RETEH AI ASSISTANT  |  PROJECT EXECUTIVE REPORT', margin, y);
  
  // Current status badge on top right
  const statusStr = sanitizeText(project.status || 'In Progress').toUpperCase();
  const isCompleted = statusStr.includes('COMPLETE');
  const badgeWidth = doc.getTextWidth(statusStr) + 8;
  const badgeX = pageWidth - margin - badgeWidth;
  doc.setFillColor(isCompleted ? 240 : 238, isCompleted ? 253 : 242, isCompleted ? 244 : 255);
  doc.setDrawColor(isCompleted ? 187 : 199, isCompleted ? 247 : 210, isCompleted ? 208 : 254);
  doc.roundedRect(badgeX, y - 4.5, badgeWidth, 6, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(isCompleted ? 21 : 79, isCompleted ? 128 : 70, isCompleted ? 61 : 229);
  doc.text(statusStr, badgeX + 4, y - 0.5);
  y += 7;

  // 3. Project Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42); // Slate-900
  const cleanTitle = sanitizeText(project.name || 'Untitled Project');
  const titleLines = doc.splitTextToSize(cleanTitle, contentWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 7 + 2;

  // 4. Description
  const rawDesc = project.description || project.desc || 'No description provided for this project.';
  const cleanDesc = sanitizeText(rawDesc);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105); // Slate-600
  const descLines = doc.splitTextToSize(cleanDesc, contentWidth);
  for (const line of descLines) {
    ensureSpace(5);
    doc.text(line, margin, y);
    y += 4.8;
  }
  y += 3;

  // 5. Summary Metrics KPI Grid (4 Columns)
  ensureSpace(24);
  doc.setFillColor(248, 250, 252); // Slate-50
  doc.setDrawColor(226, 232, 240); // Slate-200
  doc.roundedRect(margin, y, contentWidth, 22, 2, 2, 'FD');

  const tasksList = customTasks || project.taskList || [];
  const completedTasks = tasksList.filter(t => t.done).length;
  const progressVal = Number(project.progress || 0);

  const colW = contentWidth / 4;
  const metrics = [
    { label: 'STATUS', val: sanitizeText(project.status || 'In Progress') },
    { label: 'PROGRESS', val: `${progressVal}%` },
    { label: 'TASKS COMPLETED', val: `${completedTasks} of ${tasksList.length}` },
    { label: 'TARGET DUE DATE', val: sanitizeText(project.dueDate || 'Next Month') }
  ];

  metrics.forEach((m, idx) => {
    const xPos = margin + idx * colW + 4;
    // Label
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184); // Slate-400
    doc.text(m.label, xPos, y + 6.5);

    // Value
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42); // Slate-900
    doc.text(String(m.val), xPos, y + 14.5);

    // Subtle divider between cards
    if (idx < 3) {
      doc.setDrawColor(226, 232, 240);
      doc.line(margin + (idx + 1) * colW, y + 4, margin + (idx + 1) * colW, y + 18);
    }
  });

  // Small Progress Bar inside the metrics box under the Progress column
  const progColX = margin + colW + 4;
  const progBarWidth = colW - 12;
  doc.setFillColor(226, 232, 240);
  doc.roundedRect(progColX, y + 16.5, progBarWidth, 2, 1, 1, 'F');
  if (progressVal > 0) {
    doc.setFillColor(79, 70, 229);
    doc.roundedRect(progColX, y + 16.5, Math.min(progBarWidth, progBarWidth * (progressVal / 100)), 2, 1, 1, 'F');
  }

  y += 28;

  // 6. Collaborators & Access Roles (Completely filters out 'User')
  const rawMemberRoles = Array.isArray(project.memberRoles) && project.memberRoles.length > 0
    ? project.memberRoles
    : (Array.isArray(project.members) ? project.members.map(m => ({ email: m, role: 'viewer' })) : []);

  const cleanCollaborators = rawMemberRoles
    .map(item => {
      const email = sanitizeText(typeof item === 'object' ? item.email : item);
      const role = sanitizeText(typeof item === 'object' ? item.role : 'member');
      return { email, role };
    })
    .filter(item => item.email && item.email.toLowerCase() !== 'user');

  if (cleanCollaborators.length > 0) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    doc.text('Project Team & Access Roles', margin, y);
    y += 5.5;

    const collabStr = cleanCollaborators
      .map(c => `${c.email} [${c.role.charAt(0).toUpperCase() + c.role.slice(1)}]`)
      .join('   |   ');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    const collabLines = doc.splitTextToSize(collabStr, contentWidth);
    for (const line of collabLines) {
      ensureSpace(4.5);
      doc.text(line, margin, y);
      y += 4.5;
    }
    y += 5;
  }

  // 7. Project Brief & Charter (Formatted Cleanly, Stripping Markdown Artifacts)
  const rawBrief = sanitizeText(project.brief || '');
  if (rawBrief) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    doc.text('Project Charter & Specifications', margin, y);
    y += 5.5;

    const briefParagraphs = rawBrief.split(/\r?\n/);
    for (let rawPara of briefParagraphs) {
      const para = rawPara.trim();
      if (!para) {
        y += 2;
        continue;
      }

      // Check if line is a markdown heading
      if (para.startsWith('### ') || para.startsWith('## ') || para.startsWith('# ')) {
        const headingText = para.replace(/^#+\s*/, '').replace(/\*\*/g, '').trim();
        ensureSpace(8);
        y += 2;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(15, 23, 42);
        doc.text(headingText, margin, y);
        y += 5;
      } else if (para.startsWith('- ') || para.startsWith('* ')) {
        // Bullet item
        const bulletText = para.replace(/^[-*]\s*/, '').replace(/\*\*/g, '').trim();
        ensureSpace(5);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(51, 65, 85);
        doc.setFillColor(79, 70, 229);
        doc.circle(margin + 2, y - 1, 0.9, 'F');
        const bLines = doc.splitTextToSize(bulletText, contentWidth - 8);
        doc.text(bLines, margin + 6, y);
        y += bLines.length * 4.2 + 1;
      } else {
        // Normal paragraph
        const cleanPara = para.replace(/\*\*/g, '');
        ensureSpace(5);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(51, 65, 85);
        const pLines = doc.splitTextToSize(cleanPara, contentWidth);
        for (const line of pLines) {
          ensureSpace(4.5);
          doc.text(line, margin, y);
          y += 4.2;
        }
        y += 1.5;
      }
    }
    y += 4;
  }

  // 8. Key Deliverables & Milestones (Clean Vector Bullets, No %Æ)
  const deliverables = (project.deliverables || [])
    .map(d => sanitizeText(d))
    .filter(Boolean);

  if (deliverables.length > 0) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    doc.text(`Key Deliverables & Milestones (${deliverables.length})`, margin, y);
    y += 5.5;

    deliverables.forEach((d) => {
      ensureSpace(6);
      // Clean vector bullet
      doc.setFillColor(79, 70, 229);
      doc.circle(margin + 2.5, y - 1, 1.2, 'F');

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 41, 59);
      const dLines = doc.splitTextToSize(d, contentWidth - 8);
      doc.text(dLines, margin + 7, y);
      y += dLines.length * 4.5 + 1.5;
    });
    y += 4;
  }

  // 9. Tasks Breakdown & Status
  ensureSpace(16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(30, 41, 59);
  doc.text(`Tasks Execution Breakdown (${completedTasks} / ${tasksList.length} Completed)`, margin, y);
  y += 5.5;

  if (tasksList.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.5);
    doc.setTextColor(148, 163, 184);
    doc.text('No tasks recorded for this project.', margin, y);
    y += 6;
  } else {
    tasksList.forEach((t) => {
      ensureSpace(7);
      const isDone = Boolean(t.done);
      const title = sanitizeText(t.title || 'Untitled Task');
      const priority = sanitizeText(t.priority || 'medium').toUpperCase();

      // Checkbox Indicator
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      if (isDone) {
        doc.setTextColor(16, 185, 129); // Emerald
        doc.text('[DONE]', margin, y);
      } else {
        doc.setTextColor(148, 163, 184); // Slate
        doc.text('[TODO]', margin, y);
      }

      // Title
      doc.setFont('helvetica', isDone ? 'normal' : 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(isDone ? 100 : 30, isDone ? 116 : 41, isDone ? 139 : 59);
      const maxTitleW = contentWidth - 36;
      const tLines = doc.splitTextToSize(title, maxTitleW);
      doc.text(tLines[0], margin + 14, y);

      // Priority Tag on Right
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text(`Priority: ${priority}`, pageWidth - margin, y, { align: 'right' });
      y += 5.5;
    });
    y += 4;
  }

  // 10. Project Activity & Execution Log (Fully Readable, Structured Cards, No Ø>Ý)
  const rawNotes = (project.notes || [])
    .map(n => parseNote(n))
    .filter(Boolean);

  if (rawNotes.length > 0) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    doc.text(`Project Execution Log & Activity Notes (${rawNotes.length})`, margin, y);
    y += 6;

    rawNotes.forEach((entry) => {
      // Measure required space for note card
      const cardMargin = margin;
      const cardWidth = contentWidth;
      const textPadding = 6;
      const textW = cardWidth - textPadding * 2 - 4; // 4mm for left vertical bar

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      const detailLines = doc.splitTextToSize(entry.detail, textW);
      const calculatedHeight = 8 + (entry.title ? 4.5 : 0) + detailLines.length * 4 + 4;

      ensureSpace(calculatedHeight);

      // Card Background
      doc.setFillColor(248, 250, 252); // Slate-50
      doc.setDrawColor(226, 232, 240); // Slate-200
      doc.roundedRect(cardMargin, y, cardWidth, calculatedHeight, 1.5, 1.5, 'FD');

      // Left Accent Color Bar
      doc.setFillColor(entry.categoryColor[0], entry.categoryColor[1], entry.categoryColor[2]);
      doc.rect(cardMargin, y, 2.5, calculatedHeight, 'F');

      let innerY = y + 5;

      // Category Tag + Date
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(7.5);
      doc.setTextColor(entry.categoryColor[0], entry.categoryColor[1], entry.categoryColor[2]);
      doc.text(`[${entry.category}]`, cardMargin + textPadding, innerY);

      if (entry.date) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(7.5);
        doc.setTextColor(148, 163, 184); // Slate-400
        doc.text(entry.date, cardMargin + cardWidth - textPadding, innerY, { align: 'right' });
      }
      innerY += 4.5;

      // Title (if present)
      if (entry.title) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(15, 23, 42); // Slate-900
        const titleLines = doc.splitTextToSize(entry.title, textW);
        doc.text(titleLines[0], cardMargin + textPadding, innerY);
        innerY += 4.5;
      }

      // Detail Body
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(51, 65, 85); // Slate-700
      for (const dLine of detailLines) {
        doc.text(dLine, cardMargin + textPadding, innerY);
        innerY += 4;
      }

      y += calculatedHeight + 3.5;
    });
    y += 2;
  }

  // 11. Attached Files (if any)
  const attachments = (project.attachments || [])
    .map(a => sanitizeText(a))
    .filter(Boolean);

  if (attachments.length > 0) {
    ensureSpace(14);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30, 41, 59);
    doc.text(`Attached Documents (${attachments.length})`, margin, y);
    y += 5.5;

    attachments.forEach((a) => {
      ensureSpace(5.5);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(79, 70, 229);
      doc.text('[FILE]', margin, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 41, 59);
      doc.text(a, margin + 12, y);
      y += 5;
    });
    y += 4;
  }

  // 12. Footers & Page Numbers on All Pages
  const totalPages = doc.getNumberOfPages();
  const dateFormatted = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
  const timeFormatted = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit'
  });

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(148, 163, 184); // Slate-400
    doc.setDrawColor(226, 232, 240); // Divider rule
    doc.line(margin, pageHeight - 12, pageWidth - margin, pageHeight - 12);
    
    doc.text(
      `Generated by RETEH AI Personal Assistant  |  ${dateFormatted} ${timeFormatted}  |  CONFIDENTIAL`,
      margin,
      pageHeight - 7.5
    );
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 7.5, { align: 'right' });
  }

  // 13. Download Document
  const safeFilename = cleanTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'project-report';
  doc.save(`${safeFilename}-report.pdf`);
}

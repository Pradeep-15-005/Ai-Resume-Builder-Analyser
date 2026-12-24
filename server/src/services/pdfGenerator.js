import PDFDocument from 'pdfkit';
import { splitLines } from '../utils/textUtils.js';

const THEMES = {
  'modern-professional': {
    primary: '#0f2544',
    accent: '#5b46d9',
    text: '#1f2937',
    muted: '#4b5563',
    line: '#cbd5e1',
    headingFont: 'Helvetica-Bold',
    bodyFont: 'Helvetica',
    italicFont: 'Helvetica-Oblique',
    headerStyle: 'banner',
  },
  'minimal-ats': {
    primary: '#111827',
    accent: '#111827',
    text: '#111827',
    muted: '#374151',
    line: '#9ca3af',
    headingFont: 'Times-Bold',
    bodyFont: 'Times-Roman',
    italicFont: 'Times-Italic',
    headerStyle: 'classic',
  },
  'software-developer': {
    primary: '#0b192c',
    accent: '#2563eb',
    text: '#1e293b',
    muted: '#475569',
    line: '#cbd5e1',
    headingFont: 'Helvetica-Bold',
    bodyFont: 'Helvetica',
    italicFont: 'Helvetica-Oblique',
    headerStyle: 'left-bar',
  },
  'fresh-graduate': {
    primary: '#1e3a5f',
    accent: '#7c3aed',
    text: '#1f2937',
    muted: '#4b5563',
    line: '#d1d5db',
    headingFont: 'Helvetica-Bold',
    bodyFont: 'Helvetica',
    italicFont: 'Helvetica-Oblique',
    headerStyle: 'centered',
  },
};

function ensureSpace(doc, neededHeight = 40) {
  const bottomLimit = doc.page.height - doc.page.margins.bottom;
  if (doc.y + neededHeight > bottomLimit) {
    doc.addPage();
  }
}

function drawSectionHeading(doc, title, theme, contentWidth) {
  ensureSpace(doc, 42);
  doc.moveDown(0.55);
  const y = doc.y;
  doc
    .font(theme.headingFont)
    .fontSize(10.5)
    .fillColor(theme.accent === '#111827' ? theme.primary : theme.accent)
    .text(title.toUpperCase(), doc.page.margins.left, y, {
      width: contentWidth,
      characterSpacing: 0.9,
    });
  const lineY = doc.y + 1.5;
  doc
    .moveTo(doc.page.margins.left, lineY)
    .lineTo(doc.page.margins.left + contentWidth, lineY)
    .lineWidth(0.75)
    .strokeColor(theme.line)
    .stroke();
  doc.y = lineY + 6;
}

function drawBullets(doc, items, theme, contentWidth) {
  const left = doc.page.margins.left;
  for (const item of items) {
    const clean = String(item || '').trim();
    if (!clean) continue;
    doc.font(theme.bodyFont).fontSize(9.5).fillColor(theme.text);
    const height = doc.heightOfString(clean, { width: contentWidth - 14, lineGap: 1.5 });
    ensureSpace(doc, Math.min(height + 4, 120));
    const y = doc.y;
    doc.text('•', left + 3, y, { width: 10 });
    doc.text(clean, left + 14, y, { width: contentWidth - 14, lineGap: 1.5 });
    doc.moveDown(0.18);
  }
}

function drawLeftRightLine(doc, leftText, rightText, theme, contentWidth, { boldLeft = true, size = 10, color = null } = {}) {
  const left = doc.page.margins.left;
  ensureSpace(doc, 22);
  const y = doc.y;
  const rightWidth = rightText ? 150 : 0;
  const leftWidth = contentWidth - rightWidth - (rightText ? 8 : 0);

  doc
    .font(boldLeft ? theme.headingFont : theme.bodyFont)
    .fontSize(size)
    .fillColor(color || theme.text)
    .text(leftText, left, y, { width: leftWidth, continued: false });

  const afterLeftY = doc.y;

  if (rightText) {
    doc
      .font(theme.italicFont)
      .fontSize(9)
      .fillColor(theme.muted)
      .text(rightText, left + leftWidth + 8, y, { width: rightWidth, align: 'right' });
  }

  doc.y = Math.max(afterLeftY, doc.y);
}

export function generateResumePdfBuffer(resume) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 42,
      bufferPages: true,
      info: {
        Title: resume.title || resume.personalInfo?.fullName || 'Resume',
        Author: resume.personalInfo?.fullName || 'AI Resume Builder & Analyzer',
      },
    });

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const theme = THEMES[resume.template] || THEMES['modern-professional'];
    const left = doc.page.margins.left;
    const contentWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const p = resume.personalInfo || {};

    // Header rendering by template style
    const contactParts = [p.email, p.phone, p.location].filter(Boolean);
    const linkParts = [p.linkedin, p.github, p.portfolio].filter(Boolean);

    if (theme.headerStyle === 'banner') {
      const headerHeight = linkParts.length ? 76 : 62;
      doc.save();
      doc.rect(0, 0, doc.page.width, headerHeight).fill(theme.primary);
      doc.restore();

      doc
        .font(theme.headingFont)
        .fontSize(20)
        .fillColor('#ffffff')
        .text(p.fullName || 'Your Name', left, 18, { width: contentWidth });

      if (contactParts.length) {
        doc
          .font(theme.bodyFont)
          .fontSize(9)
          .fillColor('#e2e8f0')
          .text(contactParts.join('  •  '), left, doc.y + 3, { width: contentWidth });
      }
      if (linkParts.length) {
        doc
          .font(theme.bodyFont)
          .fontSize(8.5)
          .fillColor('#c7d2fe')
          .text(linkParts.join('  •  '), left, doc.y + 2, { width: contentWidth });
      }
      doc.y = headerHeight + 14;
    } else if (theme.headerStyle === 'left-bar') {
      doc.save();
      doc.rect(left, 36, 4, linkParts.length ? 56 : 44).fill(theme.accent);
      doc.restore();

      doc
        .font(theme.headingFont)
        .fontSize(21)
        .fillColor(theme.primary)
        .text(p.fullName || 'Your Name', left + 13, 36, { width: contentWidth - 13 });

      if (contactParts.length) {
        doc
          .font(theme.bodyFont)
          .fontSize(9)
          .fillColor(theme.muted)
          .text(contactParts.join('  |  '), left + 13, doc.y + 2, { width: contentWidth - 13 });
      }
      if (linkParts.length) {
        doc
          .font(theme.bodyFont)
          .fontSize(8.5)
          .fillColor(theme.accent)
          .text(linkParts.join('  |  '), left + 13, doc.y + 2, { width: contentWidth - 13 });
      }
      doc.y = Math.max(doc.y, 98) + 8;
    } else if (theme.headerStyle === 'centered') {
      doc
        .font(theme.headingFont)
        .fontSize(20)
        .fillColor(theme.primary)
        .text(p.fullName || 'Your Name', left, 38, { width: contentWidth, align: 'center' });
      if (contactParts.length) {
        doc
          .font(theme.bodyFont)
          .fontSize(9)
          .fillColor(theme.muted)
          .text(contactParts.join('  •  '), left, doc.y + 3, { width: contentWidth, align: 'center' });
      }
      if (linkParts.length) {
        doc
          .font(theme.bodyFont)
          .fontSize(8.5)
          .fillColor(theme.accent)
          .text(linkParts.join('  •  '), left, doc.y + 2, { width: contentWidth, align: 'center' });
      }
      doc.moveDown(0.5);
      doc
        .moveTo(left, doc.y)
        .lineTo(left + contentWidth, doc.y)
        .lineWidth(1.2)
        .strokeColor(theme.accent)
        .stroke();
      doc.y += 8;
    } else {
      // Minimal ATS classic
      doc
        .font(theme.headingFont)
        .fontSize(20)
        .fillColor(theme.primary)
        .text(p.fullName || 'Your Name', left, 38, { width: contentWidth, align: 'center' });
      if (contactParts.length) {
        doc
          .font(theme.bodyFont)
          .fontSize(9.5)
          .fillColor(theme.text)
          .text(contactParts.join(' | '), left, doc.y + 2, { width: contentWidth, align: 'center' });
      }
      if (linkParts.length) {
        doc
          .font(theme.bodyFont)
          .fontSize(9)
          .fillColor(theme.muted)
          .text(linkParts.join(' | '), left, doc.y + 1, { width: contentWidth, align: 'center' });
      }
      doc.moveDown(0.45);
      doc
        .moveTo(left, doc.y)
        .lineTo(left + contentWidth, doc.y)
        .lineWidth(1)
        .strokeColor(theme.primary)
        .stroke();
      doc.y += 6;
    }

    // Section order tailored slightly for Fresh Graduate
    const isFreshGrad = resume.template === 'fresh-graduate';

    const renderSummary = () => {
      if (!p.summary) return;
      drawSectionHeading(doc, 'Professional Summary', theme, contentWidth);
      doc
        .font(theme.bodyFont)
        .fontSize(9.5)
        .fillColor(theme.text)
        .text(p.summary, left, doc.y, { width: contentWidth, lineGap: 1.8 });
    };

    const renderEducation = () => {
      const list = (resume.education || []).filter((e) => e.degree || e.institution);
      if (!list.length) return;
      drawSectionHeading(doc, 'Education', theme, contentWidth);
      for (const edu of list) {
        drawLeftRightLine(doc, edu.degree || 'Degree', edu.graduationYear || '', theme, contentWidth, {
          boldLeft: true,
          size: 10,
          color: theme.primary,
        });
        const sub = [edu.institution, edu.grade ? `Score: ${edu.grade}` : ''].filter(Boolean).join('  •  ');
        if (sub) {
          doc.font(theme.bodyFont).fontSize(9.2).fillColor(theme.muted).text(sub, left, doc.y, { width: contentWidth });
        }
        if (edu.coursework) {
          doc
            .font(theme.bodyFont)
            .fontSize(9)
            .fillColor(theme.text)
            .text(`Relevant Coursework: ${edu.coursework}`, left, doc.y + 1, { width: contentWidth });
        }
        doc.moveDown(0.35);
      }
    };

    const renderSkills = () => {
      const s = resume.skills || {};
      const rows = [
        ['Languages', s.languages],
        ['Technical Skills', s.technical],
        ['Frameworks & Libraries', s.frameworks],
        ['Tools & Platforms', s.tools],
        ['Soft Skills', s.soft],
      ].filter(([, arr]) => Array.isArray(arr) && arr.length > 0);
      if (!rows.length) return;

      drawSectionHeading(doc, 'Skills', theme, contentWidth);
      for (const [label, arr] of rows) {
        ensureSpace(doc, 18);
        doc
          .font(theme.headingFont)
          .fontSize(9.3)
          .fillColor(theme.primary)
          .text(`${label}: `, left, doc.y, { continued: true, width: contentWidth })
          .font(theme.bodyFont)
          .fillColor(theme.text)
          .text(arr.join(', '), { lineGap: 1.5 });
        doc.moveDown(0.15);
      }
    };

    const renderExperience = () => {
      const list = (resume.experience || []).filter((x) => x.jobTitle || x.company || x.responsibilities);
      if (!list.length) return;
      drawSectionHeading(doc, 'Experience', theme, contentWidth);
      for (const exp of list) {
        const titleLine = [exp.jobTitle, exp.company].filter(Boolean).join(' — ');
        drawLeftRightLine(doc, titleLine || 'Role', exp.duration || '', theme, contentWidth, {
          boldLeft: true,
          size: 10,
          color: theme.primary,
        });
        if (exp.location) {
          doc.font(theme.italicFont).fontSize(8.8).fillColor(theme.muted).text(exp.location, left, doc.y, { width: contentWidth });
        }
        const bullets = [...splitLines(exp.responsibilities), ...splitLines(exp.achievements)];
        if (bullets.length) {
          doc.moveDown(0.15);
          drawBullets(doc, bullets, theme, contentWidth);
        }
        doc.moveDown(0.3);
      }
    };

    const renderProjects = () => {
      const list = (resume.projects || []).filter((pr) => pr.title || pr.description);
      if (!list.length) return;
      drawSectionHeading(doc, 'Projects', theme, contentWidth);
      for (const pr of list) {
        const titleLine = pr.role ? `${pr.title || 'Project'} (${pr.role})` : pr.title || 'Project';
        drawLeftRightLine(doc, titleLine, pr.technologies || '', theme, contentWidth, {
          boldLeft: true,
          size: 10,
          color: theme.primary,
        });
        const bullets = [...splitLines(pr.description), ...splitLines(pr.achievements)];
        if (bullets.length) {
          doc.moveDown(0.15);
          drawBullets(doc, bullets, theme, contentWidth);
        }
        if (pr.link) {
          doc.font(theme.bodyFont).fontSize(8.5).fillColor(theme.accent).text(pr.link, left + 14, doc.y, { width: contentWidth - 14 });
        }
        doc.moveDown(0.3);
      }
    };

    const renderCertifications = () => {
      const list = (resume.certifications || []).filter((c) => c.name);
      if (!list.length) return;
      const certs = list.filter((c) => c.type !== 'achievement' && c.type !== 'activity');
      const achievements = list.filter((c) => c.type === 'achievement' || c.type === 'activity');

      if (certs.length) {
        drawSectionHeading(doc, 'Certifications', theme, contentWidth);
        const items = certs.map((c) => [c.name, c.issuer, c.year, c.details].filter(Boolean).join(' — '));
        drawBullets(doc, items, theme, contentWidth);
      }
      if (achievements.length) {
        drawSectionHeading(doc, 'Achievements & Activities', theme, contentWidth);
        const items = achievements.map((a) => [a.name, a.issuer, a.year, a.details].filter(Boolean).join(' — '));
        drawBullets(doc, items, theme, contentWidth);
      }
    };

    if (isFreshGrad) {
      renderSummary();
      renderEducation();
      renderSkills();
      renderProjects();
      renderExperience();
      renderCertifications();
    } else if (resume.template === 'software-developer') {
      renderSummary();
      renderSkills();
      renderExperience();
      renderProjects();
      renderEducation();
      renderCertifications();
    } else {
      renderSummary();
      renderExperience();
      renderProjects();
      renderEducation();
      renderSkills();
      renderCertifications();
    }

    // Subtle footer page numbers when multiple pages
    const range = doc.bufferedPageRange();
    if (range.count > 1) {
      for (let i = range.start; i < range.start + range.count; i++) {
        doc.switchToPage(i);
        doc
          .font(theme.bodyFont)
          .fontSize(8)
          .fillColor('#94a3b8')
          .text(`Page ${i + 1} of ${range.count}`, left, doc.page.height - 28, {
            width: contentWidth,
            align: 'center',
            lineBreak: false,
          });
      }
    }

    doc.end();
  });
}

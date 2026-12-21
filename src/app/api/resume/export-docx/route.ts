import { NextRequest, NextResponse } from 'next/server';
import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from 'docx';
import { ResumeDocumentSchema } from '@shared/schemas';
import { guardApiRequest } from '@/lib/security/api-guard';

export const runtime = 'nodejs';

function sectionHeading(title: string) {
  return new Paragraph({
    spacing: { before: 220, after: 80 },
    border: {
      bottom: { color: 'CBD5E1', space: 3, style: BorderStyle.SINGLE, size: 6 },
    },
    children: [
      new TextRun({
        text: title.toUpperCase(),
        bold: true,
        size: 21,
        color: '0F172A',
        font: 'Calibri',
      }),
    ],
  });
}

export async function POST(req: NextRequest) {
  const guard = await guardApiRequest(req, { bucket: 'resume-export', maxRequests: 15 });
  if (!guard.ok) return guard.response;
  try {
    const resume = ResumeDocumentSchema.parse(await req.json());
    const c = resume.content;
    const contactParts = [c.email, c.phone, c.location].filter(Boolean);
    const linkParts = c.links.filter((l) => l.url).map((l) => l.url);

    const children: Paragraph[] = [
      new Paragraph({
        heading: HeadingLevel.TITLE,
        alignment: AlignmentType.LEFT,
        spacing: { after: 40 },
        children: [
          new TextRun({
            text: c.fullName,
            bold: true,
            size: 36,
            color: '0F172A',
            font: 'Calibri',
          }),
        ],
      }),
    ];

    if (c.headline) {
      children.push(
        new Paragraph({
          spacing: { after: 40 },
          children: [
            new TextRun({ text: c.headline, size: 22, color: '334155', font: 'Calibri' }),
          ],
        })
      );
    }
    if (contactParts.length || linkParts.length) {
      children.push(
        new Paragraph({
          spacing: { after: 120 },
          children: [
            new TextRun({
              text: [...contactParts, ...linkParts].join('  |  '),
              size: 18,
              color: '475569',
              font: 'Calibri',
            }),
          ],
        })
      );
    }

    if (c.summary.trim()) {
      children.push(sectionHeading('Summary'));
      children.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [new TextRun({ text: c.summary, size: 20, font: 'Calibri' })],
        })
      );
    }

    if (c.education.length > 0) {
      children.push(sectionHeading('Education'));
      for (const edu of c.education) {
        const dates = [edu.startDate, edu.isCurrent ? 'Present' : edu.endDate]
          .filter(Boolean)
          .join(' – ');
        children.push(
          new Paragraph({
            spacing: { before: 60, after: 20 },
            children: [
              new TextRun({ text: `${edu.degree}${edu.fieldOfStudy ? ` in ${edu.fieldOfStudy}` : ''}`, bold: true, size: 20, font: 'Calibri' }),
              new TextRun({ text: dates ? `  (${dates})` : '', color: '64748B', size: 19, font: 'Calibri' }),
            ],
          })
        );
        children.push(
          new Paragraph({
            spacing: { after: 40 },
            children: [
              new TextRun({
                text: `${edu.institution}${edu.grade ? ` · ${edu.grade}` : ''}`,
                italics: true,
                size: 19,
                color: '334155',
                font: 'Calibri',
              }),
            ],
          })
        );
      }
    }

    if (c.skillGroups.length > 0) {
      children.push(sectionHeading('Skills'));
      for (const group of c.skillGroups) {
        if (group.skills.length === 0) continue;
        children.push(
          new Paragraph({
            spacing: { after: 40 },
            children: [
              new TextRun({ text: `${group.category}: `, bold: true, size: 20, font: 'Calibri' }),
              new TextRun({ text: group.skills.join(', '), size: 20, font: 'Calibri' }),
            ],
          })
        );
      }
    }

    if (c.experience.length > 0) {
      children.push(sectionHeading('Experience'));
      for (const exp of c.experience) {
        const dates = [exp.startDate, exp.isCurrent ? 'Present' : exp.endDate]
          .filter(Boolean)
          .join(' – ');
        children.push(
          new Paragraph({
            spacing: { before: 70, after: 20 },
            children: [
              new TextRun({ text: `${exp.role} — ${exp.company}`, bold: true, size: 20, font: 'Calibri' }),
              new TextRun({ text: dates ? `  (${dates})` : '', color: '64748B', size: 19, font: 'Calibri' }),
            ],
          })
        );
        for (const bullet of exp.bullets.filter(Boolean)) {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { after: 30 },
              children: [new TextRun({ text: bullet, size: 19, font: 'Calibri' })],
            })
          );
        }
      }
    }

    if (c.projects.length > 0) {
      children.push(sectionHeading('Projects'));
      for (const proj of c.projects) {
        children.push(
          new Paragraph({
            spacing: { before: 70, after: 20 },
            children: [
              new TextRun({ text: proj.title, bold: true, size: 20, font: 'Calibri' }),
              new TextRun({ text: proj.role ? ` · ${proj.role}` : '', color: '475569', size: 19, font: 'Calibri' }),
            ],
          })
        );
        if (proj.description) {
          children.push(
            new Paragraph({
              spacing: { after: 20 },
              children: [new TextRun({ text: proj.description, size: 19, font: 'Calibri' })],
            })
          );
        }
        for (const h of proj.highlights.filter(Boolean)) {
          children.push(
            new Paragraph({
              bullet: { level: 0 },
              spacing: { after: 25 },
              children: [new TextRun({ text: h, size: 19, font: 'Calibri' })],
            })
          );
        }
      }
    }

    if (c.certifications.length > 0) {
      children.push(sectionHeading('Certifications'));
      for (const cert of c.certifications) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 30 },
            children: [
              new TextRun({ text: cert.name, bold: true, size: 19, font: 'Calibri' }),
              new TextRun({
                text: `${cert.issuer ? ` — ${cert.issuer}` : ''}${cert.issueDate ? ` (${cert.issueDate})` : ''}`,
                size: 19,
                color: '475569',
                font: 'Calibri',
              }),
            ],
          })
        );
      }
    }

    if (c.achievements.length > 0) {
      children.push(sectionHeading('Achievements'));
      for (const ach of c.achievements) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            spacing: { after: 30 },
            children: [
              new TextRun({ text: ach.title, bold: true, size: 19, font: 'Calibri' }),
              new TextRun({
                text: ach.description ? ` — ${ach.description}` : '',
                size: 19,
                font: 'Calibri',
              }),
            ],
          })
        );
      }
    }

    const doc = new Document({
      sections: [{ properties: { page: { margin: { top: 720, right: 720, bottom: 720, left: 720 } } }, children }],
    });

    const buffer = await Packer.toBuffer(doc);
    const safeName = resume.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'hireable-resume';

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="${safeName}.docx"`,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'DOCX export failed';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

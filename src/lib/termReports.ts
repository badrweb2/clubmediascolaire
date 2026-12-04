import ExcelJS from 'exceljs';
import { CONTENT_TYPE_LABELS } from './mediaUtils.ts';
import type { PublishStatus, TermReportData } from '../types.ts';

export interface TermReportExportOptions {
  includeStats?: boolean;
  includeStudents?: boolean;
  includeWorks?: boolean;
}

const STATUS_LABELS_AR: Record<PublishStatus, string> = {
  published: 'منشور',
  draft: 'مسودة',
  pending_review: 'بانتظار المراجعة',
  scheduled: 'مجدول للنشر',
};

function applyLandscapeSheetSetup(sheet: ExcelJS.Worksheet) {
  sheet.pageSetup = {
    paperSize: 9, // A4
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    margins: {
      left: 0.35,
      right: 0.35,
      top: 0.45,
      bottom: 0.45,
      header: 0.25,
      footer: 0.25,
    },
  };
}

function styleTableHeaderRow(row: ExcelJS.Row, bgArgb = 'FF1E3A8A') {
  row.height = 28;
  row.eachCell((cell) => {
    cell.font = { name: 'Arial', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF93C5FD' } },
      bottom: { style: 'medium', color: { argb: 'FF1E40AF' } },
      left: { style: 'thin', color: { argb: 'FF93C5FD' } },
      right: { style: 'thin', color: { argb: 'FF93C5FD' } },
    };
  });
}

function styleDataRow(row: ExcelJS.Row, zebra: boolean) {
  row.height = 23;
  row.eachCell({ includeEmpty: true }, (cell) => {
    cell.font = { name: 'Arial', size: 10, color: { argb: 'FF0F172A' } };
    if (zebra) {
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
    }
    cell.alignment = { vertical: 'middle', horizontal: 'right', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
    };
  });
}

function addBannerTitle(
  sheet: ExcelJS.Worksheet,
  colSpan: number,
  title: string,
  subtitle: string
) {
  sheet.mergeCells(1, 1, 1, colSpan);
  const titleCell = sheet.getCell(1, 1);
  titleCell.value = title;
  titleCell.font = { name: 'Arial', size: 14, bold: true, color: { argb: 'FF1E3A8A' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  sheet.getRow(1).height = 30;

  sheet.mergeCells(2, 1, 2, colSpan);
  const subCell = sheet.getCell(2, 1);
  subCell.value = subtitle;
  subCell.font = { name: 'Arial', size: 10, color: { argb: 'FF475569' } };
  subCell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  sheet.getRow(2).height = 22;
}

export async function downloadTermExcelReport(
  data: TermReportData,
  options: TermReportExportOptions = {}
): Promise<void> {
  const includeStats = options.includeStats ?? true;
  const includeStudents = options.includeStudents ?? true;
  const includeWorks = options.includeWorks ?? true;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = data.platform_title || data.school_name || 'المنصة التعليمية';
  workbook.created = new Date();

  const subtitle = `${data.school_name} • ${data.term_label} • الموسم الدراسي: ${data.academic_year} • تاريخ الإصدار: ${data.generated_at.slice(0, 10)}`;

  // 1) Sheet 1: الملخص العام
  const summarySheet = workbook.addWorksheet('الملخص العام', {
    views: [{ rightToLeft: true }],
  });
  applyLandscapeSheetSetup(summarySheet);
  summarySheet.columns = [
    { width: 34 },
    { width: 24 },
    { width: 36 },
  ];
  addBannerTitle(summarySheet, 3, `التقرير الإداري الفصلي — ${data.platform_title}`, subtitle);

  const metaHeader = summarySheet.getRow(4);
  metaHeader.values = ['البيان الإداري', 'القيمة / الإحصاء', 'ملاحظات التوثيق'];
  styleTableHeaderRow(metaHeader);

  const metaRows: Array<[string, string | number, string]> = [
    ['المؤسسة التعليمية', data.school_name || '—', 'التوثيق الرسمي للمؤسسة'],
    ['اسم المنصة', data.platform_title || '—', 'واجهة النشر والإعلام المدرسي'],
    ['الفترة / الدورة', data.term_label || '—', 'نطاق التقرير الإداري'],
    ['الموسم الدراسي', data.academic_year || '—', 'السنة الدراسية المرجعية'],
    ['إعداد / إشراف', data.director_name || 'الإدارة التربوية', 'الجهة المصادقة على التقرير'],
  ];

  if (includeStats) {
    metaRows.push(
      ['إجمالي الإنتاجات المسجلة', data.summary.total_works, 'يشمل المنشور والمجدول وقيد المراجعة والمسودات'],
      ['الإنتاجات المنشورة', data.summary.published_works, 'الأعمال المتاحة حالياً للعموم'],
      ['إنتاجات بانتظار المراجعة', data.summary.pending_review_works, 'مرفوعة من الأساتذة المساعدين وبانتظار الاعتماد'],
      ['إنتاجات مجدولة للنشر', data.summary.scheduled_works, 'تُنشر تلقائياً عند حلول موعدها'],
      ['المسودات غير المنشورة', data.summary.draft_works, 'قيد الإعداد الداخلي'],
      ['عدد التلاميذ المشاركين', data.summary.unique_students, 'الأسماء الفريدة لأصحاب الإنتاجات'],
      ['إجمالي المشاهدات', data.summary.total_views, 'مجموع مشاهدات جميع الأعمال'],
      ['إجمالي التشجيعات (إعجاب)', data.summary.total_likes, 'مجموع تفاعلات الزوار والأسر'],
      ['إجمالي التعليقات والتشجيعات المكتوبة', data.summary.total_comments, 'العبارات التشجيعية المسجلة'],
      ['إجمالي زيارات المنصة', data.summary.total_site_visits, 'الزيارات الكلية المسجلة بالبوابة']
    );
  }

  metaRows.forEach((vals, idx) => {
    const r = summarySheet.getRow(5 + idx);
    r.values = vals;
    styleDataRow(r, idx % 2 === 1);
    r.getCell(1).font = { name: 'Arial', size: 10, bold: true, color: { argb: 'FF1E293B' } };
    r.getCell(2).alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  });

  // 2) Sheet 2: المستويات والأندية والتصنيفات
  if (includeStats) {
    const breakdownSheet = workbook.addWorksheet('المستويات والأندية والتصنيفات', {
      views: [{ rightToLeft: true }],
    });
    applyLandscapeSheetSetup(breakdownSheet);
    breakdownSheet.columns = [
      { width: 32 },
      { width: 22 },
      { width: 16 },
      { width: 18 },
      { width: 18 },
    ];
    addBannerTitle(breakdownSheet, 5, 'توزيع الإنتاجات حسب المستويات والتصنيفات والأندية', subtitle);

    let cursor = 4;

    // A) By Grade
    const gradeTitle = breakdownSheet.getRow(cursor++);
    gradeTitle.values = ['أولاً: الإحصاء حسب المستوى الدراسي'];
    gradeTitle.getCell(1).font = { name: 'Arial', size: 12, bold: true, color: { argb: 'FF0F766E' } };
    const gradeHeader = breakdownSheet.getRow(cursor++);
    gradeHeader.values = ['المستوى الدراسي', 'عدد الإنتاجات', 'إجمالي المشاهدات', 'إجمالي التشجيعات', 'متوسط المشاهدات'];
    styleTableHeaderRow(gradeHeader, 'FF0F766E');

    data.by_grade.forEach((g, idx) => {
      const r = breakdownSheet.getRow(cursor++);
      const avg = g.works_count > 0 ? Math.round(g.total_views / g.works_count) : 0;
      r.values = [g.grade_level || 'غير محدد', g.works_count, g.total_views, g.total_likes, avg];
      styleDataRow(r, idx % 2 === 1);
    });

    cursor += 1;

    // B) By Category
    const catTitle = breakdownSheet.getRow(cursor++);
    catTitle.values = ['ثانياً: الإحصاء حسب التصنيف الرئيسي'];
    catTitle.getCell(1).font = { name: 'Arial', size: 12, bold: true, color: { argb: 'FF1E40AF' } };
    const catHeader = breakdownSheet.getRow(cursor++);
    catHeader.values = ['التصنيف', 'عدد الإنتاجات', 'إجمالي المشاهدات', 'إجمالي التشجيعات', 'متوسط المشاهدات'];
    styleTableHeaderRow(catHeader, 'FF1E40AF');

    data.by_category.forEach((c, idx) => {
      const r = breakdownSheet.getRow(cursor++);
      const avg = c.works_count > 0 ? Math.round(c.total_views / c.works_count) : 0;
      r.values = [c.category_name || 'عام', c.works_count, c.total_views, c.total_likes, avg];
      styleDataRow(r, idx % 2 === 1);
    });

    cursor += 1;

    // C) By Club
    const clubTitle = breakdownSheet.getRow(cursor++);
    clubTitle.values = ['ثالثاً: نشاط الأندية المدرسية'];
    clubTitle.getCell(1).font = { name: 'Arial', size: 12, bold: true, color: { argb: 'FF6D28D9' } };
    const clubHeader = breakdownSheet.getRow(cursor++);
    clubHeader.values = ['اسم النادي المدرسي', 'الأستاذ المشرف', 'عدد الأعضاء', 'عدد الإنتاجات', 'المشاهدات / التشجيعات'];
    styleTableHeaderRow(clubHeader, 'FF6D28D9');

    data.by_club.forEach((cl, idx) => {
      const r = breakdownSheet.getRow(cursor++);
      r.values = [
        cl.club_name,
        cl.supervisor || '—',
        cl.members_count,
        cl.works_count,
        `${cl.total_views} مشاهدة • ${cl.total_likes} تشجيع`,
      ];
      styleDataRow(r, idx % 2 === 1);
    });
  }

  // 3) Sheet 3: لوحة الشرف والأنشط
  if (includeStudents) {
    const studentsSheet = workbook.addWorksheet('لوحة الشرف والأنشط', {
      views: [{ rightToLeft: true, state: 'frozen', ySplit: 4 }],
    });
    applyLandscapeSheetSetup(studentsSheet);
    studentsSheet.columns = [
      { width: 10 },
      { width: 28 },
      { width: 22 },
      { width: 18 },
      { width: 14 },
      { width: 16 },
      { width: 16 },
      { width: 28 },
    ];
    addBannerTitle(studentsSheet, 8, 'قائمة أنشط التلاميذ المبدعين ولوحة الشرف', subtitle);

    const stHeader = studentsSheet.getRow(4);
    stHeader.values = [
      'الترتيب',
      'اسم التلميذ / المجموعة',
      'المستوى الدراسي',
      'القسم / النادي',
      'عدد الإنتاجات',
      'إجمالي المشاهدات',
      'إجمالي التشجيعات',
      'المجالات والتصنيفات',
    ];
    styleTableHeaderRow(stHeader, 'FFB45309');

    data.top_students.forEach((st, idx) => {
      const r = studentsSheet.getRow(5 + idx);
      r.values = [
        idx + 1,
        st.student_name,
        st.grade_level || '—',
        st.class_section || '—',
        st.works_count,
        st.total_views,
        st.total_likes,
        (st.categories || []).join('، '),
      ];
      styleDataRow(r, idx % 2 === 1);
      r.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
    });
  }

  // 4) Sheet 4: سجل الإنتاجات الكامل
  if (includeWorks) {
    const worksSheet = workbook.addWorksheet('سجل الإنتاجات الكامل', {
      views: [{ rightToLeft: true, state: 'frozen', ySplit: 4 }],
    });
    applyLandscapeSheetSetup(worksSheet);
    worksSheet.columns = [
      { width: 8 },
      { width: 32 },
      { width: 24 },
      { width: 20 },
      { width: 18 },
      { width: 18 },
      { width: 16 },
      { width: 16 },
      { width: 14 },
      { width: 12 },
      { width: 12 },
    ];
    addBannerTitle(worksSheet, 11, 'السجل التفصيلي الكامل للإنتاجات والمشاريع التربوية', subtitle);

    const wHeader = worksSheet.getRow(4);
    wHeader.values = [
      '#',
      'عنوان الإنتاج',
      'صاحب الإنتاج',
      'المستوى الدراسي',
      'القسم / النادي',
      'التصنيف',
      'نوع المحتوى',
      'الحالة',
      'تاريخ النشر',
      'المشاهدات',
      'التشجيعات',
    ];
    styleTableHeaderRow(wHeader, 'FF1E3A8A');

    data.works.forEach((w, idx) => {
      const r = worksSheet.getRow(5 + idx);
      r.values = [
        idx + 1,
        w.title,
        w.student_name || '—',
        w.grade_level || '—',
        w.class_section || '—',
        w.category_name || '—',
        CONTENT_TYPE_LABELS[w.content_type] || w.content_type,
        STATUS_LABELS_AR[w.status] || w.status,
        w.publish_date || '—',
        w.views_count || 0,
        w.likes_count || 0,
      ];
      styleDataRow(r, idx % 2 === 1);
      r.getCell(1).alignment = { vertical: 'middle', horizontal: 'center' };
      r.getCell(10).alignment = { vertical: 'middle', horizontal: 'center' };
      r.getCell(11).alignment = { vertical: 'middle', horizontal: 'center' };
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `التقرير_الفصلي_${today}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

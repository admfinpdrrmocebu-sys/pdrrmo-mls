'use client';

import { jsPDF } from 'jspdf';
import {
  BAGONG_PILIPINAS_LOGO_BASE64,
  CAPITOL_LOGO_BASE64,
  PDRRMO_LOGO_BASE64,
} from '@/lib/header-logos';
import type { RdanaFormData, RdanaFormEntry } from './rdana-types';

const ORANGE: [number, number, number] = [196, 89, 17];
const BLUE_BANNER: [number, number, number] = [0, 112, 192];
const BORDER_DARK: [number, number, number] = [40, 40, 40];
const TEXT_DARK: [number, number, number] = [20, 20, 20];
const TEXT_MUTED: [number, number, number] = [75, 80, 90];
const TABLE_HEADER_GRAY: [number, number, number] = [180, 176, 176];
const SIGNOFF_GRAY: [number, number, number] = [148, 148, 148];
const REF_RED: [number, number, number] = [192, 0, 0];

export interface BuiltRdanaPdf {
  doc: jsPDF;
  blob: Blob;
  blobUrl: string;
  fileName: string;
}

function drawCheckbox(
  doc: jsPDF,
  x: number,
  y: number,
  checked: boolean,
  label: string,
  fontSize = 6.8
) {
  const boxSize = 5.5;
  doc.setDrawColor(...BORDER_DARK);
  doc.setLineWidth(0.55);
  doc.rect(x, y - boxSize + 1, boxSize, boxSize);
  if (checked) {
    doc.setFillColor(...BLUE_BANNER);
    doc.rect(x + 1.1, y - boxSize + 2.1, boxSize - 2.2, boxSize - 2.2, 'F');
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(fontSize);
  doc.setTextColor(...TEXT_DARK);
  doc.text(label, x + boxSize + 3, y);
}

function drawSectionBar(
  doc: jsPDF,
  x: number,
  y: number,
  width: number,
  title: string,
  note?: string
) {
  const h = 13;
  doc.setDrawColor(...BORDER_DARK);
  doc.setLineWidth(0.7);
  doc.setFillColor(255, 255, 255);
  doc.rect(x, y, width, h, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(...ORANGE);
  doc.text(title, x + 4, y + 9.2);
  if (note) {
    const titleW = doc.getTextWidth(title);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.6);
    doc.setTextColor(...ORANGE);
    doc.text(` ${note}`, x + 4 + titleW, y + 9.2);
  }
  return y + h;
}

function drawLabeledLine(
  doc: jsPDF,
  x: number,
  y: number,
  label: string,
  value: string,
  lineEndX: number,
  suffix?: string
) {
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...TEXT_DARK);
  doc.text(label, x, y);
  const labelW = doc.getTextWidth(label);
  const suffixW = suffix ? doc.getTextWidth(suffix) + 3 : 0;
  const lineStartX = x + labelW + 2;
  const actualEndX = Math.max(lineStartX + 20, lineEndX - suffixW);

  doc.setDrawColor(110, 110, 110);
  doc.setLineWidth(0.45);
  doc.line(lineStartX, y + 1.5, actualEndX, y + 1.5);

  if (value) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...TEXT_DARK);
    const maxW = actualEndX - lineStartX - 3;
    const clipped = doc.splitTextToSize(value, Math.max(20, maxW))[0] as string;
    doc.text(clipped, lineStartX + 2, y);
  }

  if (suffix) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(6.4);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(suffix, actualEndX + 2, y);
  }
}

function drawPageFooter(
  doc: jsPDF,
  pageWidth: number,
  pageHeight: number,
  margin: number,
  pageNumber: number,
  includeAndamContact = false
) {
  const stripeY = pageHeight - 24;
  doc.setDrawColor(235, 190, 160);
  doc.setLineWidth(0.6);
  doc.line(margin, stripeY - 4, pageWidth - margin, stripeY - 4);

  if (includeAndamContact) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...ORANGE);
    doc.text('ANDAM SUGBO', margin, stripeY + 6);
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(6.5);
    doc.text('#AndamSugbo', margin + 20, stripeY + 13);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(...TEXT_DARK);
    doc.text(
      '0998 591 2685   |   0916 731 4547   |   pdrrmo.cebu@gmail.com',
      margin + 125,
      stripeY + 4
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(
      'Cebu PDRRMO Complex, Sitio Grotto, Apas, Cebu City 6000 Philippines',
      margin + 125,
      stripeY + 13
    );
  } else {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(6.5);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(
      'Province of Cebu — Provincial Disaster Risk Reduction and Management Office (RDANA)',
      margin,
      stripeY + 7
    );
  }

  // Official Blue Page Badge
  const badgeSize = 15;
  doc.setFillColor(...BLUE_BANNER);
  doc.rect(
    pageWidth - margin - badgeSize,
    stripeY - 1,
    badgeSize,
    badgeSize,
    'F'
  );
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text(
    String(pageNumber),
    pageWidth - margin - badgeSize / 2,
    stripeY + 9.2,
    { align: 'center' }
  );
}

function renderOfficialRdanaPages(
  doc: jsPDF,
  entry: RdanaFormEntry,
  data: RdanaFormData,
  startWithNewPage: boolean
) {
  const pageWidth = doc.internal.pageSize.getWidth(); // 595.28
  const pageHeight = doc.internal.pageSize.getHeight(); // 841.89
  const margin = 28;
  const contentWidth = pageWidth - margin * 2; // 539.28

  if (startWithNewPage) {
    doc.addPage();
  }

  // =========================================================================
  // PAGE 1: Official Letterhead + Sections 1 to 6.2
  // =========================================================================
  let y = 18;

  // 3 Official Centered Seals
  const logoSize = 36;
  const logoGap = 10;
  const totalLogosW = logoSize * 3 + logoGap * 2;
  const logoStartX = (pageWidth - totalLogosW) / 2;
  try {
    doc.addImage(CAPITOL_LOGO_BASE64, 'PNG', logoStartX, y, logoSize, logoSize);
    doc.addImage(
      BAGONG_PILIPINAS_LOGO_BASE64,
      'PNG',
      logoStartX + logoSize + logoGap,
      y,
      logoSize,
      logoSize
    );
    doc.addImage(
      PDRRMO_LOGO_BASE64,
      'PNG',
      logoStartX + (logoSize + logoGap) * 2,
      y,
      logoSize,
      logoSize
    );
  } catch {
    // Continue rendering text header if image decode fails
  }
  y += logoSize + 15;

  // Province of Cebu + PDRRMO Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(...ORANGE);
  doc.text('PROVINCE OF CEBU', pageWidth / 2, y, { align: 'center' });
  y += 14;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...TEXT_DARK);
  doc.text(
    'PROVINCIAL DISASTER RISK REDUCTION AND MANAGEMENT OFFICE',
    pageWidth / 2,
    y,
    { align: 'center' }
  );
  y += 5;

  doc.setDrawColor(...ORANGE);
  doc.setLineWidth(0.9);
  doc.line(margin + 55, y, pageWidth - margin - 55, y);
  y += 12;

  // Official Blue Header Banner
  const bannerH = 26;
  doc.setFillColor(...BLUE_BANNER);
  doc.setDrawColor(...BORDER_DARK);
  doc.setLineWidth(0.7);
  doc.rect(margin, y, contentWidth, bannerH, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(255, 255, 255);
  const bannerTitle =
    entry.formNumber === 1
      ? 'RDANA FORM 1: To be accomplished within the first 72 HOURS after emergency/disaster'
      : 'RDANA FORM 2: Detailed Sectoral Damage & Recovery Needs Assessment';
  doc.text(bannerTitle, pageWidth / 2, y + 11, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.6);
  doc.text(
    'The purpose of this document is to determine the life-threatening situation and life-saving needs of the affected population immediately after the disaster or emergency.',
    pageWidth / 2,
    y + 20.5,
    { align: 'center' }
  );
  y += bannerH;

  // SECTION 1: PROFILE OF THE DISASTER & RDANA MISSION
  y = drawSectionBar(doc, margin, y, contentWidth, '1.  PROFILE OF THE DISASTER & RDANA MISSION');

  // 1.1 & 1.2 Split Box
  const s1TopH = 82;
  const splitX = margin + contentWidth * 0.46;
  doc.setDrawColor(...BORDER_DARK);
  doc.setLineWidth(0.7);
  doc.rect(margin, y, contentWidth, s1TopH);
  doc.line(splitX, y, splitX, y + s1TopH);

  // Left: 1.1 EMERGENCY OPERATION
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...TEXT_DARK);
  doc.text('1.1 EMERGENCY OPERATION', margin + 4, y + 10);
  drawLabeledLine(doc, margin + 4, y + 21, '1.1.1 Name of Operation/Event:', data.operationName, splitX - 5);
  drawLabeledLine(doc, margin + 4, y + 32, '1.1.2 Type of Disaster/Event:', data.disasterType, splitX - 5);
  drawLabeledLine(
    doc,
    margin + 4,
    y + 43,
    '1.1.3 Date and Time of Event:',
    data.eventDateTime.replace('T', ' '),
    splitX - 5
  );

  // Right: 1.2 RDANA MISSION
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.text('1.2 RDANA MISSION', splitX + 4, y + 10);
  drawLabeledLine(doc, splitX + 4, y + 20, '1.2.1 Region:', data.region, margin + contentWidth - 5, '(required)');
  drawLabeledLine(doc, splitX + 4, y + 30, '1.2.2 Province:', data.province, margin + contentWidth - 5, '(required)');
  drawLabeledLine(
    doc,
    splitX + 4,
    y + 40,
    '1.2.3 City/Municipality:',
    data.cityMunicipality,
    margin + contentWidth - 5,
    '(required)'
  );
  drawLabeledLine(doc, splitX + 4, y + 50, '1.2.4 Barangay:', data.barangay, margin + contentWidth - 5, '(required)');
  drawLabeledLine(doc, splitX + 4, y + 60, '1.2.5 Sitio/Purok:', data.sitioPurok, margin + contentWidth - 5);
  const gpsVal =
    data.gpsLatitude || data.gpsLongitude
      ? `${data.gpsLatitude || '—'}, ${data.gpsLongitude || '—'}`
      : '';
  drawLabeledLine(doc, splitX + 4, y + 70, '1.2.6 GPS Coordinate:', gpsVal, margin + contentWidth - 5);
  drawLabeledLine(
    doc,
    splitX + 4,
    y + 79,
    '1.2.7 Date and Time of RDANA:',
    data.rdanaDateTime.replace('T', ' '),
    margin + contentWidth - 5,
    '(required)'
  );
  y += s1TopH;

  // 1.3 LOCAL AUTHORITIES / PERSONS INTERVIEWED
  const s13H = 42;
  doc.rect(margin, y, contentWidth, s13H);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.setTextColor(...TEXT_DARK);
  doc.text('1.3 LOCAL AUTHORITIES/PERSONS INTERVIEWED', margin + 4, y + 9.5);
  drawLabeledLine(doc, margin + 4, y + 19, '1.3.1 Name:', data.intervieweeName, margin + contentWidth * 0.72);
  drawLabeledLine(doc, margin + contentWidth * 0.74, y + 19, '1.3.2 Age:', data.intervieweeAge, margin + contentWidth - 5);
  drawLabeledLine(
    doc,
    margin + 4,
    y + 29,
    '1.3.3 Office/Organization:',
    data.intervieweeOffice,
    margin + contentWidth * 0.56
  );
  drawLabeledLine(
    doc,
    margin + contentWidth * 0.58,
    y + 29,
    '1.3.4 Designation:',
    data.intervieweeDesignation,
    margin + contentWidth - 5
  );
  drawLabeledLine(
    doc,
    margin + 4,
    y + 38.5,
    '1.3.5 Phone number:',
    data.intervieweePhone,
    margin + contentWidth * 0.45
  );
  drawLabeledLine(
    doc,
    margin + contentWidth * 0.47,
    y + 38.5,
    '1.3.6 Email:',
    data.intervieweeEmail,
    margin + contentWidth - 5
  );
  y += s13H;

  // 1.4 SUMMARY DESCRIPTION
  const s14H = 44;
  doc.rect(margin, y, contentWidth, s14H);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  doc.text(
    '1.4 SUMMARY DESCRIPTION OF DISASTER / INCIDENT (IMPACT AND LOCATION)',
    margin + 4,
    y + 9.5
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  const summaryLines = doc.splitTextToSize(
    data.summaryDescription || '—',
    contentWidth - 10
  ) as string[];
  doc.text(summaryLines.slice(0, 3), margin + 4, y + 19);
  y += s14H;

  // SECTION 2: INITIAL IMPACT (DEMOGRAPHICS)
  y = drawSectionBar(doc, margin, y, contentWidth, '2.  INITIAL IMPACT: (DEMOGRAPHICS)');
  const s2H = 104;
  doc.rect(margin, y, contentWidth, s2H);

  const colW3 = contentWidth / 3;
  drawLabeledLine(doc, margin + 4, y + 11, '2.1 Affected Families:', String(data.affectedFamilies), margin + colW3 - 4);
  drawLabeledLine(doc, margin + colW3 + 4, y + 11, '2.3 Displaced Families (Inside ECs):', '—', margin + colW3 * 2 - 4);
  drawLabeledLine(doc, margin + colW3 * 2 + 4, y + 11, '2.5 Displaced Families (Outside ECs):', '—', margin + contentWidth - 4);

  drawLabeledLine(doc, margin + 4, y + 22, '2.2 Affected Persons:', String(data.affectedPersons), margin + colW3 - 4);
  drawLabeledLine(
    doc,
    margin + colW3 + 4,
    y + 22,
    '2.4 Displaced Persons (Inside ECs):',
    String(data.displacedInsideEc),
    margin + colW3 * 2 - 4
  );
  drawLabeledLine(
    doc,
    margin + colW3 * 2 + 4,
    y + 22,
    '2.6 Displaced Persons (Outside ECs):',
    String(data.displacedOutsideEc),
    margin + contentWidth - 4
  );

  // 2.2a Affected children mini-grid
  const childY = y + 32;
  const childH = 19;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.6);
  doc.text('2.2a Affected children:', margin + 4, childY - 2);
  const childColW = contentWidth / 4;
  doc.rect(margin, childY, contentWidth, childH);
  ['Age 0-2:', 'Age 3-5:', 'Age 6-12:', 'Age 13-17:'].forEach((lbl, idx) => {
    if (idx > 0) {
      doc.line(margin + childColW * idx, childY, margin + childColW * idx, childY + childH);
    }
    doc.text(lbl, margin + childColW * idx + 4, childY + 8);
  });

  drawLabeledLine(doc, margin + 4, childY + childH + 9, '2.2b PWD:', '—', margin + 120);
  drawLabeledLine(doc, margin + 130, childY + childH + 9, '2.2c Elderly:', '—', margin + 250);
  const totalDisp = data.displacedInsideEc + data.displacedOutsideEc;
  drawLabeledLine(
    doc,
    margin + 260,
    childY + childH + 9,
    'Total Displaced Persons:',
    String(totalDisp),
    margin + contentWidth - 5
  );

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(6.1);
  doc.setTextColor(...TEXT_MUTED);
  doc.text(
    'Depending on the type of disaster, BASELINE may be equal to AFFECTED; but in all situations, DISPLACED is a subset of AFFECTED; RETURNING is a subset of DISPLACED.',
    margin + 4,
    childY + childH + 18
  );

  const casY = childY + childH + 28;
  drawLabeledLine(doc, margin + 4, casY, '2.7 Missing (Male):', '—', margin + colW3 - 4);
  drawLabeledLine(doc, margin + colW3 + 4, casY, '2.8 Missing (Female):', '—', margin + colW3 * 2 - 4);
  drawLabeledLine(doc, margin + colW3 * 2 + 4, casY, '2.9 Missing (Total):', String(data.casualtiesMissing), margin + contentWidth - 4);

  drawLabeledLine(doc, margin + 4, casY + 10.5, '2.10 Injured (Male):', '—', margin + colW3 - 4);
  drawLabeledLine(doc, margin + colW3 + 4, casY + 10.5, '2.11 Injured (Female):', '—', margin + colW3 * 2 - 4);
  drawLabeledLine(doc, margin + colW3 * 2 + 4, casY + 10.5, '2.12 Injured (Total):', String(data.casualtiesInjured), margin + contentWidth - 4);

  drawLabeledLine(doc, margin + 4, casY + 21, '2.13 Dead (Male):', '—', margin + colW3 - 4);
  drawLabeledLine(doc, margin + colW3 + 4, casY + 21, '2.14 Dead (Female):', '—', margin + colW3 * 2 - 4);
  drawLabeledLine(doc, margin + colW3 * 2 + 4, casY + 21, '2.15 Dead (Total):', String(data.casualtiesDead), margin + contentWidth - 4);
  y += s2H;

  // SECTION 3: ACCESSIBILITY
  y = drawSectionBar(doc, margin, y, contentWidth, '3.  ACCESSIBILITY');
  const s3H = 82;
  doc.rect(margin, y, contentWidth, s3H);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...TEXT_DARK);
  doc.text('3.1 Is the community accessible?', margin + 4, y + 10);
  drawCheckbox(doc, margin + 150, y + 10, data.landAccessible === 'yes' || data.landAccessible === 'partial', 'Yes');
  drawCheckbox(doc, margin + 210, y + 10, data.landAccessible === 'no', 'No');

  doc.line(margin, y + 14, margin + contentWidth, y + 14);
  doc.text('3.2 How can the community be reached? [check all that applies]', margin + 4, y + 23);
  const modes = data.accessModes;
  drawCheckbox(doc, margin + 4, y + 32, false, 'Car or Bus');
  drawCheckbox(doc, margin + 62, y + 32, modes.includes('4x4 Vehicle'), '4WD / Trucks');
  drawCheckbox(doc, margin + 135, y + 32, false, 'Motorcycle');
  drawCheckbox(doc, margin + 195, y + 32, modes.includes('Foot / Trek'), 'Foot');
  drawCheckbox(doc, margin + 235, y + 32, modes.includes('Boat / Sea'), 'Boat');
  drawCheckbox(doc, margin + 275, y + 32, false, 'Airplane');
  drawCheckbox(doc, margin + 325, y + 32, modes.includes('Air / Helicopter'), 'Helicopter');
  drawCheckbox(doc, margin + 385, y + 32, false, 'Horse/cow/carabao');

  doc.line(margin, y + 36, margin + contentWidth, y + 36);
  doc.text('3.3 Are there road segments or bridges that are damaged?', margin + 4, y + 45);
  drawCheckbox(doc, margin + 210, y + 45, data.landAccessible === 'partial' || data.landAccessible === 'no', 'Yes');
  drawCheckbox(doc, margin + 260, y + 45, data.landAccessible === 'yes', 'No');
  doc.text('3.3.1 If yes, please indicate details below:', margin + 4, y + 54);
  drawCheckbox(doc, margin + 155, y + 54, data.landAccessible === 'partial', 'Partially passable');
  drawCheckbox(doc, margin + 245, y + 54, data.landAccessible === 'no', 'Totally Unpassable');

  doc.line(margin, y + 58, margin + contentWidth, y + 58);
  doc.text('3.4 Immediate needs / Road Obstruction Remarks:', margin + 4, y + 67);
  drawLabeledLine(
    doc,
    margin + 4,
    y + 77,
    'Remarks / Others:',
    data.accessibilityRemarks,
    margin + contentWidth - 5
  );
  y += s3H;

  // SECTION 4: POWER OR ELECTRICITY
  y = drawSectionBar(doc, margin, y, contentWidth, '4.  POWER OR ELECTRICITY');
  const s4H = 82;
  doc.rect(margin, y, contentWidth, s4H);
  const s4Mid = margin + contentWidth * 0.48;
  doc.line(s4Mid, y, s4Mid, y + s4H);
  doc.line(margin, y + 46, margin + contentWidth, y + 46);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text('4.1 Is there electricity in the community?', margin + 4, y + 10);
  drawCheckbox(doc, margin + 4, y + 20, data.powerStatus === 'normal', 'Yes');
  drawCheckbox(doc, margin + 62, y + 20, data.powerStatus === 'outage', 'None (Totally, no power)');
  drawCheckbox(
    doc,
    margin + 4,
    y + 30,
    data.powerStatus === 'intermittent' || Boolean(data.percentWithoutPower),
    `Partial (% without power): ${data.percentWithoutPower ? `${data.percentWithoutPower}%` : '____'}`
  );
  drawCheckbox(doc, margin + 4, y + 40, false, 'Limited / No power before disaster');

  doc.text('4.2 Based on observations, check if true:', s4Mid + 4, y + 10);
  drawCheckbox(doc, s4Mid + 4, y + 20, false, 'Fallen electric posts');
  drawCheckbox(doc, s4Mid + 115, y + 20, false, 'Damaged electric tower');
  drawCheckbox(doc, s4Mid + 4, y + 30, false, 'Power lines are cut');
  drawCheckbox(doc, s4Mid + 115, y + 30, false, 'Damaged transformers');
  drawCheckbox(doc, s4Mid + 4, y + 40, false, 'Damaged Power Plant');

  doc.text('4.3 Fuel stock days remaining: ________', margin + 4, y + 58);
  doc.text('4.4 Urgent power (electricity) needs:', s4Mid + 4, y + 56);
  drawCheckbox(doc, s4Mid + 4, y + 66, false, 'Generators / Solar Power Kit');
  drawCheckbox(doc, s4Mid + 4, y + 76, false, 'Gasoline / Diesel for Generators');
  y += s4H;

  // SECTION 5: COMMUNICATIONS
  y = drawSectionBar(doc, margin, y, contentWidth, '5.  COMMUNICATIONS');
  const s5H = 74;
  doc.rect(margin, y, contentWidth, s5H);
  const comms = data.commChannels;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text('5.1 Telecommunication services operational (has signal):', margin + 4, y + 10);
  drawCheckbox(doc, margin + 200, y + 10, comms.includes('Mobile / Cellular'), 'Mobile / Cellular (Smart / Globe)');
  drawCheckbox(doc, margin + 355, y + 10, comms.includes('Internet / Starlink'), 'Internet / Starlink');

  doc.line(margin, y + 14, margin + contentWidth, y + 14);
  doc.text('5.2 Broadcast & Alternative communications operational:', margin + 4, y + 24);
  drawCheckbox(doc, margin + 4, y + 34, comms.includes('VHF/UHF Radio'), 'VHF / UHF Radio');
  drawCheckbox(doc, margin + 105, y + 34, comms.includes('Satellite Phone'), 'Satellite Phone');
  drawCheckbox(doc, margin + 195, y + 34, false, 'Radio AM/FM');
  drawCheckbox(doc, margin + 275, y + 34, false, 'HF/SSB Radio');
  drawCheckbox(doc, margin + 355, y + 34, false, 'BGAN / V-SAT');

  doc.line(margin, y + 39, margin + contentWidth, y + 39);
  doc.text('5.3 Immediate need on communication / Others:', margin + 4, y + 49);
  drawCheckbox(doc, margin + 4, y + 59, false, 'Mobile Phone connection');
  drawCheckbox(doc, margin + 120, y + 59, false, 'Internet connection');
  drawCheckbox(doc, margin + 215, y + 59, false, 'Charging station');
  drawCheckbox(doc, margin + 305, y + 59, false, 'Public Address System');
  drawLabeledLine(doc, margin + 4, y + 69, 'Others / Notes:', data.commOtherRemarks, margin + contentWidth - 5);
  y += s5H;

  // SECTION 6: EVACUATION CENTER DETAILS (6.1 - 6.2)
  y = drawSectionBar(doc, margin, y, contentWidth, '6.  EVACUATION CENTER DETAILS');
  const s6TopH = 26;
  doc.rect(margin, y, contentWidth, s6TopH);
  const s6Mid = margin + contentWidth * 0.5;
  doc.line(s6Mid, y, s6Mid, y + s6TopH);

  const hasEcs = data.evacuationCenters.some((ec) => ec.name.trim().length > 0);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text('6.1 Is there an evacuation center in the community?', margin + 4, y + 10);
  drawCheckbox(doc, margin + 4, y + 20, hasEcs, 'Yes');
  drawCheckbox(doc, margin + 52, y + 20, !hasEcs, 'No [Skip to next section]');

  doc.text('6.2 If yes, is there a designated camp manager?', s6Mid + 4, y + 10);
  drawCheckbox(doc, s6Mid + 4, y + 20, hasEcs, 'Yes');
  drawCheckbox(doc, s6Mid + 52, y + 20, false, 'No');

  drawPageFooter(doc, pageWidth, pageHeight, margin, 1);

  // =========================================================================
  // PAGE 2: Sections 6.3–6.5, 7, 8, 9, 10, 11
  // =========================================================================
  doc.addPage();
  y = 26;

  // 6.3 Evacuation Center Summary Table
  const ecBoxStartY = y;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...TEXT_DARK);
  doc.text('6.3 Evacuation Center summary', margin + 4, y + 10);
  y += 14;

  const ecColW = [165, 130, 84, 80, 80.28];
  const ecHeaderH = 24;
  doc.setFillColor(...TABLE_HEADER_GRAY);
  doc.setDrawColor(...BORDER_DARK);
  doc.setLineWidth(0.6);
  doc.rect(margin, y, contentWidth, ecHeaderH, 'FD');

  let cx = margin;
  const ecHeaders = ['Name of Evacuation Center', 'Address / Barangay', 'Status / GPS', '# FAMILY', '# PERSON'];
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(...TEXT_DARK);
  ecHeaders.forEach((hdr, i) => {
    if (i > 0) doc.line(cx, y, cx, y + ecHeaderH);
    doc.text(hdr, cx + ecColW[i] / 2, y + 14.5, { align: 'center' });
    cx += ecColW[i];
  });
  y += ecHeaderH;

  const validEcs = data.evacuationCenters.filter((r) => r.name.trim());
  const ecRowCount = Math.max(6, validEcs.length);
  const ecRowH = 14;
  for (let i = 0; i < ecRowCount; i++) {
    const row = validEcs[i];
    doc.rect(margin, y, contentWidth, ecRowH);
    let rx = margin;
    const cells = row
      ? [row.name, row.barangay || '—', row.status, String(row.families), String(row.persons)]
      : ['', '', '', '', ''];
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    cells.forEach((cell, ci) => {
      if (ci > 0) doc.line(rx, y, rx, y + ecRowH);
      if (cell) {
        const clipped = doc.splitTextToSize(cell, ecColW[ci] - 6)[0] as string;
        doc.text(clipped, ci >= 3 ? rx + ecColW[ci] / 2 : rx + 3, y + 9.5, {
          align: ci >= 3 ? 'center' : 'left',
        });
      }
      rx += ecColW[ci];
    });
    y += ecRowH;
  }

  // 6.4 & 6.5 checklists
  const s64H = 56;
  doc.rect(margin, y, contentWidth, s64H);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.text('6.4 Existing protection mechanisms in community / evacuation sites:', margin + 4, y + 10);
  drawCheckbox(doc, margin + 4, y + 19, false, 'Security Patrols');
  drawCheckbox(doc, margin + 95, y + 19, false, 'Police Presence / Patrols');
  drawCheckbox(doc, margin + 215, y + 19, false, 'VAWC / BCPC Desk');
  drawCheckbox(doc, margin + 320, y + 19, false, 'Women / Child-Friendly Spaces');
  doc.line(margin, y + 24, margin + contentWidth, y + 24);
  doc.text('6.5 Operational facilities in evacuation areas:', margin + 4, y + 33);
  drawCheckbox(doc, margin + 4, y + 43, false, 'Lighting & Ventilation');
  drawCheckbox(doc, margin + 115, y + 43, false, 'Cooking & Washing Areas');
  drawCheckbox(doc, margin + 240, y + 43, false, 'Separate Male/Female/PWD Toilets');
  drawCheckbox(doc, margin + 405, y + 43, false, 'Medical / Health Desk');
  drawCheckbox(doc, margin + 4, y + 52, false, 'Camp Management Team');
  drawCheckbox(doc, margin + 135, y + 52, false, 'Breastfeeding Areas');
  drawCheckbox(doc, margin + 240, y + 52, false, 'Libreng Tawag / Charging');
  y += s64H;
  doc.rect(margin, ecBoxStartY, contentWidth, y - ecBoxStartY);

  // SECTION 7: RELIEF ASSISTANCE
  y = drawSectionBar(
    doc,
    margin,
    y,
    contentWidth,
    '7.  RELIEF ASSISTANCE',
    '(e.g., Family Food Packs, Clothes, Sleeping Implements, Kitchen Utensils, Water Kits, Cash, others)'
  );
  const validRelief = data.reliefAssistance.filter((r) => r.assistanceType.trim());
  const hasRelief = validRelief.length > 0;
  doc.rect(margin, y, contentWidth, 24);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...TEXT_DARK);
  doc.text('7.1 Has the community/EC received assistance?', margin + 4, y + 10);
  drawCheckbox(doc, margin + 185, y + 10, hasRelief, 'Yes');
  drawCheckbox(doc, margin + 235, y + 10, !hasRelief, 'No [skip to next section]');
  doc.text('7.2 If yes, please list below:', margin + 4, y + 20);
  y += 24;

  const relColW = [140, 155, 75, 85, 84.28];
  const relHeaderH = 20;
  doc.setFillColor(...TABLE_HEADER_GRAY);
  doc.rect(margin, y, contentWidth, relHeaderH, 'FD');
  let rcx = margin;
  ['NAME or ORGANIZATION', 'ASSISTANCE PARTICULAR', 'QUANTITY', 'UNIT', 'SERVICE DATE / NOTES'].forEach(
    (hdr, i) => {
      if (i > 0) doc.line(rcx, y, rcx, y + relHeaderH);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.6);
      doc.text(hdr, rcx + relColW[i] / 2, y + 12.5, { align: 'center' });
      rcx += relColW[i];
    }
  );
  y += relHeaderH;

  const relRows = Math.max(6, validRelief.length);
  for (let i = 0; i < relRows; i++) {
    const row = validRelief[i];
    doc.rect(margin, y, contentWidth, 14);
    let rx = margin;
    const cells = row
      ? [row.sourceAgency || '—', row.assistanceType, String(row.quantity), row.unit || '—', data.rdanaDateTime.split('T')[0] || '—']
      : ['', '', '', '', ''];
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    cells.forEach((cell, ci) => {
      if (ci > 0) doc.line(rx, y, rx, y + 14);
      if (cell) {
        const clipped = doc.splitTextToSize(cell, relColW[ci] - 6)[0] as string;
        doc.text(clipped, ci === 2 ? rx + relColW[ci] / 2 : rx + 3, y + 9.5, {
          align: ci === 2 ? 'center' : 'left',
        });
      }
      rx += relColW[ci];
    });
    y += 14;
  }

  // SECTION 8: SEARCH-RESCUE-RETRIEVAL
  y = drawSectionBar(doc, margin, y, contentWidth, '8.  SEARCH-RESCUE-RETRIEVAL');
  const s8H = 44;
  doc.rect(margin, y, contentWidth, s8H);
  const s8Mid = margin + contentWidth * 0.45;
  doc.line(s8Mid, y, s8Mid, y + s8H);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text('8.1 Is SEARCH-RESCUE-RETRIEVAL needed?', margin + 4, y + 11);
  drawCheckbox(doc, margin + 4, y + 23, data.srrNeeded === 'yes', 'Yes');
  drawCheckbox(doc, margin + 48, y + 23, data.srrNeeded === 'no', 'No [Skip]');
  drawCheckbox(doc, margin + 120, y + 23, data.srrNeeded === '', 'Do not know');
  doc.text('8.2 Priority SRR Needs / Remarks:', s8Mid + 4, y + 11);
  const srrLines = doc.splitTextToSize(data.srrRemarks || '—', contentWidth - (s8Mid - margin) - 8) as string[];
  doc.text(srrLines.slice(0, 3), s8Mid + 4, y + 21);
  y += s8H;

  // SECTION 9: LAW and ORDER
  y = drawSectionBar(doc, margin, y, contentWidth, '9.  LAW and ORDER');
  const s9H = 52;
  doc.rect(margin, y, contentWidth, s9H);
  const s9Mid = margin + contentWidth * 0.45;
  doc.line(s9Mid, y, s9Mid, y + s9H);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text('9.1 Is LAW AND ORDER a problem?', margin + 4, y + 11);
  drawCheckbox(doc, margin + 4, y + 23, data.lawOrderStatus === 'tense', 'Yes (Tense / Needs Augmentation)');
  drawCheckbox(doc, margin + 4, y + 34, data.lawOrderStatus === 'stable', 'No (Stable)');
  doc.text('9.2–9.3 Security Presence & Remarks:', s9Mid + 4, y + 11);
  const lawLines = doc.splitTextToSize(data.lawOrderRemarks || '—', contentWidth - (s9Mid - margin) - 8) as string[];
  doc.text(lawLines.slice(0, 4), s9Mid + 4, y + 22);
  y += s9H;

  // SECTION 10: SHELTER
  y = drawSectionBar(doc, margin, y, contentWidth, '10.  SHELTER');
  const s10H = 50;
  doc.rect(margin, y, contentWidth, s10H);
  drawLabeledLine(
    doc,
    margin + 4,
    y + 12,
    '10.1 Number of destroyed houses (irreparable):',
    String(data.housesTotallyDamaged),
    margin + 270
  );
  drawLabeledLine(
    doc,
    margin + 4,
    y + 24,
    '10.2 Number of damaged houses (repairable):',
    String(data.housesPartiallyDamaged),
    margin + 270
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.text('10.3 Most immediate need on shelter:', margin + 4, y + 36);
  drawCheckbox(doc, margin + 4, y + 45, false, 'GI Sheets');
  drawCheckbox(doc, margin + 65, y + 45, false, 'Tarpaulins');
  drawCheckbox(doc, margin + 130, y + 45, false, 'Tents');
  drawCheckbox(doc, margin + 178, y + 45, false, 'Lumber / Plywood');
  drawCheckbox(doc, margin + 268, y + 45, false, 'Sleeping Mat / Blanket');
  y += s10H;

  // SECTION 11: FOOD SECURITY
  y = drawSectionBar(doc, margin, y, contentWidth, '11.  FOOD SECURITY');
  const s11H = 52;
  doc.rect(margin, y, contentWidth, s11H);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text('11.1 Do people have sufficient access to food (3+ days)?', margin + 4, y + 11);
  drawCheckbox(doc, margin + 220, y + 11, data.foodSufficiency === 'sufficient', 'Yes (Sufficient)');
  drawCheckbox(doc, margin + 310, y + 11, data.foodSufficiency === 'critical', 'No (Critical)');
  doc.line(margin, y + 16, margin + contentWidth, y + 16);
  drawLabeledLine(
    doc,
    margin + 4,
    y + 28,
    '11.5 Immediate Food Needs:',
    data.foodNeeds || '—',
    margin + contentWidth - 5
  );
  drawCheckbox(doc, margin + 4, y + 42, false, 'Cooked food');
  drawCheckbox(doc, margin + 78, y + 42, false, 'Food pack');
  drawCheckbox(doc, margin + 145, y + 42, false, 'Rice');
  drawCheckbox(doc, margin + 190, y + 42, false, 'Fresh produce');
  drawCheckbox(doc, margin + 270, y + 42, false, 'Cash');

  drawPageFooter(doc, pageWidth, pageHeight, margin, 2);

  // =========================================================================
  // PAGE 3: Sections 12 to 19.2
  // =========================================================================
  doc.addPage();
  y = 26;

  // SECTION 12: WATER SUPPLY
  y = drawSectionBar(doc, margin, y, contentWidth, '12.  WATER SUPPLY');
  const s12H = 66;
  doc.rect(margin, y, contentWidth, s12H);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text('12.1 Is there access to potable water for drinking?', margin + 4, y + 11);
  drawCheckbox(doc, margin + 205, y + 11, data.potableWaterAvailable === 'yes', 'Yes');
  drawCheckbox(doc, margin + 250, y + 11, data.potableWaterAvailable === 'no', 'No');
  doc.line(margin, y + 17, margin + contentWidth, y + 17);
  drawLabeledLine(doc, margin + 4, y + 29, '12.3–12.5 Water Source / Immediate Needs:', data.waterSourceNeeds || '—', margin + contentWidth - 5);
  drawCheckbox(doc, margin + 4, y + 44, false, 'Jerry cans');
  drawCheckbox(doc, margin + 80, y + 44, false, 'Bottled water');
  drawCheckbox(doc, margin + 165, y + 44, false, 'Water Distribution/Delivery');
  drawCheckbox(doc, margin + 305, y + 44, false, 'Water Purification Device');
  drawCheckbox(doc, margin + 430, y + 44, false, 'Cash');
  y += s12H;

  // SECTION 13: SANITATION
  y = drawSectionBar(doc, margin, y, contentWidth, '13.  SANITATION');
  const s13SecH = 62;
  doc.rect(margin, y, contentWidth, s13SecH);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text('13.1 Is there access to functioning sanitary / toilet facilities?', margin + 4, y + 11);
  drawCheckbox(doc, margin + 235, y + 11, data.functionalToiletsAvailable === 'yes', 'Yes');
  drawCheckbox(doc, margin + 280, y + 11, data.functionalToiletsAvailable === 'insufficient', 'No / Insufficient');
  doc.line(margin, y + 17, margin + contentWidth, y + 17);
  drawLabeledLine(doc, margin + 4, y + 29, '13.4 Most immediate WASH needs:', data.washNeeds || '—', margin + contentWidth - 5);
  drawCheckbox(doc, margin + 4, y + 44, false, 'Toilet facilities');
  drawCheckbox(doc, margin + 95, y + 44, false, 'Bathing facilities');
  drawCheckbox(doc, margin + 190, y + 44, false, 'Hygiene kits');
  drawCheckbox(doc, margin + 270, y + 44, false, 'Dignity Kits');
  drawCheckbox(doc, margin + 345, y + 44, false, 'Solid Waste Management');
  y += s13SecH;

  // SECTION 14: HEALTH
  y = drawSectionBar(doc, margin, y, contentWidth, '14.  HEALTH');
  const s14SecH = 68;
  doc.rect(margin, y, contentWidth, s14SecH);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text('14.1–14.2 Are Health Facilities / Services functional?', margin + 4, y + 11);
  drawCheckbox(doc, margin + 215, y + 11, data.healthFacilitiesFunctional === 'yes', 'Yes (Functional)');
  drawCheckbox(doc, margin + 305, y + 11, data.healthFacilitiesFunctional === 'damaged', 'No (Damaged / Closed)');
  doc.line(margin, y + 17, margin + contentWidth, y + 17);
  drawLabeledLine(doc, margin + 4, y + 30, '14.5 Immediate Medical Needs:', data.medicalNeeds || '—', margin + contentWidth - 5);
  drawCheckbox(doc, margin + 4, y + 46, false, 'Mobile clinics');
  drawCheckbox(doc, margin + 90, y + 46, false, 'Health personnel');
  drawCheckbox(doc, margin + 185, y + 46, false, 'Medicines');
  drawCheckbox(doc, margin + 255, y + 46, false, 'Medical Supplies');
  drawCheckbox(doc, margin + 350, y + 46, false, 'Maternity & Newborn Kits');
  y += s14SecH;

  // SECTION 15: NUTRITION
  y = drawSectionBar(doc, margin, y, contentWidth, '15.  NUTRITION');
  const s15H = 62;
  doc.rect(margin, y, contentWidth, s15H);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text('15.1–15.3 Is Infant & Young Child Feeding (IYCF) support needed?', margin + 4, y + 11);
  drawCheckbox(doc, margin + 255, y + 11, data.iycfSupportNeeded === 'yes', 'Yes');
  drawCheckbox(doc, margin + 300, y + 11, data.iycfSupportNeeded === 'no', 'No');
  doc.line(margin, y + 17, margin + contentWidth, y + 17);
  drawLabeledLine(doc, margin + 4, y + 30, '15.4 Nutrition Remarks / Needs:', data.nutritionRemarks || '—', margin + contentWidth - 5);
  drawCheckbox(doc, margin + 4, y + 46, false, 'Food');
  drawCheckbox(doc, margin + 60, y + 46, false, 'Food supplements');
  drawCheckbox(doc, margin + 155, y + 46, false, 'Bottled water');
  drawCheckbox(doc, margin + 240, y + 46, false, 'Management of severe malnutrition');
  y += s15H;

  // SECTION 16: PROTECTION
  y = drawSectionBar(doc, margin, y, contentWidth, '16.  PROTECTION');
  const s16H = 68;
  doc.rect(margin, y, contentWidth, s16H);
  const vGroups = data.vulnerableGroups;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text('16.2 Presence of vulnerable groups who need assistance:', margin + 4, y + 11);
  drawCheckbox(doc, margin + 4, y + 22, vGroups.includes('Women / Children'), 'Women / Children / Unaccompanied Minors');
  drawCheckbox(doc, margin + 195, y + 22, vGroups.includes('Elderly'), 'Elderly / Seniors');
  drawCheckbox(doc, margin + 295, y + 22, vGroups.includes('PWDs'), 'PWDs');
  drawCheckbox(doc, margin + 350, y + 22, false, 'Pregnant / Lactating');
  doc.line(margin, y + 28, margin + contentWidth, y + 28);
  drawLabeledLine(doc, margin + 4, y + 41, '16.4 Protection Concerns / Essential Services:', data.protectionConcerns || '—', margin + contentWidth - 5);
  drawCheckbox(doc, margin + 4, y + 55, false, 'Referral');
  drawCheckbox(doc, margin + 70, y + 55, false, 'Police Presence');
  drawCheckbox(doc, margin + 160, y + 55, false, 'Social Services');
  drawCheckbox(doc, margin + 250, y + 55, false, 'Counseling / Debriefing');
  y += s16H;

  // SECTION 17: EDUCATION
  y = drawSectionBar(doc, margin, y, contentWidth, '17.  EDUCATION');
  const s17H = 58;
  doc.rect(margin, y, contentWidth, s17H);
  drawLabeledLine(
    doc,
    margin + 4,
    y + 12,
    '17.1 Number of schools / classrooms used as evacuation centers:',
    String(data.schoolsAsEvacuationCenters),
    margin + 320
  );
  drawLabeledLine(
    doc,
    margin + 4,
    y + 24,
    '17.3–17.4 Number of schools / classrooms damaged:',
    String(data.schoolsDamaged),
    margin + 320
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.text('17.5 Most urgent educational needs:', margin + 4, y + 37);
  drawCheckbox(doc, margin + 4, y + 48, false, 'Safe spaces to hold classes');
  drawCheckbox(doc, margin + 135, y + 48, false, 'Learning Materials');
  drawCheckbox(doc, margin + 235, y + 48, false, 'Repair of Damaged Buildings');
  drawCheckbox(doc, margin + 375, y + 48, false, 'WASH at Learning Sites');
  y += s17H;

  // SECTION 18: LIVELIHOOD / EARLY RECOVERY
  y = drawSectionBar(doc, margin, y, contentWidth, '18.  LIVELIHOOD / EARLY RECOVERY');
  const s18H = 56;
  doc.rect(margin, y, contentWidth, s18H);
  const liv = data.livelihoodsAffected;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text('18.1 Primary livelihood affected:', margin + 4, y + 11);
  drawCheckbox(doc, margin + 140, y + 11, liv.includes('Agriculture'), 'Agriculture');
  drawCheckbox(doc, margin + 215, y + 11, liv.includes('Fisheries'), 'Fisheries');
  drawCheckbox(doc, margin + 285, y + 11, liv.includes('Small Business'), 'Small Business');
  doc.line(margin, y + 17, margin + contentWidth, y + 17);
  drawLabeledLine(doc, margin + 4, y + 30, '18.2 Immediate Early Recovery Needs:', data.earlyRecoveryNeeds || '—', margin + contentWidth - 5);
  drawCheckbox(doc, margin + 4, y + 44, false, 'Transport');
  drawCheckbox(doc, margin + 80, y + 44, false, 'Cash for Work');
  drawCheckbox(doc, margin + 165, y + 44, false, 'Debris clearance');
  drawCheckbox(doc, margin + 260, y + 44, false, 'Cash / Tools / Seeds');
  y += s18H;

  // SECTION 19: COMMUNITY ENGAGEMENT (19.1 - 19.2)
  y = drawSectionBar(doc, margin, y, contentWidth, '19.  COMMUNITY ENGAGEMENT');
  const s19H = 60;
  doc.rect(margin, y, contentWidth, s19H);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text('19.1 Is a community feedback / information mechanism active?', margin + 4, y + 11);
  drawCheckbox(doc, margin + 245, y + 11, data.communityFeedbackActive === 'yes', 'Yes');
  drawCheckbox(doc, margin + 290, y + 11, data.communityFeedbackActive === 'no', 'No');
  doc.line(margin, y + 17, margin + contentWidth, y + 17);
  drawLabeledLine(doc, margin + 4, y + 31, '19.2 Key Community Concerns / Info Needs:', data.communityConcerns || '—', margin + contentWidth - 5);
  drawCheckbox(doc, margin + 4, y + 46, false, 'General situation');
  drawCheckbox(doc, margin + 105, y + 46, false, 'What aid is coming');
  drawCheckbox(doc, margin + 205, y + 46, false, 'Weather situation');
  drawCheckbox(doc, margin + 305, y + 46, false, 'Health advice');

  drawPageFooter(doc, pageWidth, pageHeight, margin, 3);

  // =========================================================================
  // PAGE 4: Section 19.3, Section 20, Submitted By Table, References & Footer
  // =========================================================================
  doc.addPage();
  y = 28;

  // 19.3 Sources of Information
  const s193H = 44;
  doc.setDrawColor(...BORDER_DARK);
  doc.setLineWidth(0.7);
  doc.rect(margin, y, contentWidth, s193H);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...TEXT_DARK);
  doc.text('19.3 What are the main sources of information?', margin + 4, y + 10);
  drawCheckbox(doc, margin + 4, y + 21, false, 'Friends/neighbors/family');
  drawCheckbox(doc, margin + 115, y + 21, false, 'Community leader');
  drawCheckbox(doc, margin + 210, y + 21, false, 'Government official');
  drawCheckbox(doc, margin + 315, y + 21, false, 'TV (national/local)');
  drawCheckbox(doc, margin + 4, y + 33, false, 'Newspaper');
  drawCheckbox(doc, margin + 115, y + 33, false, 'AM/FM radio');
  drawCheckbox(doc, margin + 210, y + 33, false, 'Aid worker');
  drawCheckbox(doc, margin + 315, y + 33, false, 'Social media');
  y += s193H;

  // SECTION 20: OVER-ALL ASSESSMENT
  y = drawSectionBar(
    doc,
    margin,
    y,
    contentWidth,
    '20.  OVER-ALL ASSESSMENT',
    '(not to be asked from the key informant, but as a concluding observation of the enumerator)'
  );
  const s20H = 124;
  doc.rect(margin, y, contentWidth, s20H);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(...TEXT_DARK);
  doc.text('20.1 When you consider the general situation in the area, would you say:', margin + 4, y + 11);
  const hasDead = data.casualtiesDead > 0;
  const hasInjured = data.casualtiesInjured > 0;
  drawCheckbox(doc, margin + 4, y + 22, !hasDead && !hasInjured, 'People are facing serious problems in the area');
  drawCheckbox(doc, margin + 4, y + 33, hasInjured && !hasDead, 'As a result of the emergency, people will get sick and might even die');
  drawCheckbox(doc, margin + 4, y + 44, hasDead, 'As a result of the emergency, many people have already died');

  doc.setFont('helvetica', 'bold');
  doc.text('20.2 Please provide general justification for the answer:', margin + 4, y + 58);
  doc.setFont('helvetica', 'normal');
  const overallLines = doc.splitTextToSize(
    data.overallAssessment || '—',
    contentWidth - 10
  ) as string[];
  doc.text(overallLines.slice(0, 6), margin + 4, y + 70);
  y += s20H + 22;

  // SUBMITTED BY TABLE (Official Gray/White 4-Column Layout)
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(...TEXT_DARK);
  doc.text('Submitted by:', margin, y);
  y += 10;

  const subRowH = 20;
  const subCols = [86, 183.64, 86, 183.64];
  const signRows: Array<[string, string, string, string]> = [
    ['NAME', data.signOffName || '—', 'DESIGNATION', data.signOffDesignation || '—'],
    ['ORGANIZATION', data.signOffOrganization || 'Cebu PDRRMO', 'RDANA Team', entry.formNumber === 1 ? 'RDANA Form 1' : 'RDANA Form 2'],
    ['CONTACT #', data.signOffContact || '—', 'EMAIL', data.signOffEmail || '—'],
  ];

  signRows.forEach(([l1, v1, l2, v2]) => {
    let sx = margin;
    // Label 1 (Gray bg, white bold text)
    doc.setFillColor(...SIGNOFF_GRAY);
    doc.setDrawColor(...BORDER_DARK);
    doc.setLineWidth(0.7);
    doc.rect(sx, y, subCols[0], subRowH, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text(l1, sx + 5, y + 12.5);
    sx += subCols[0];

    // Value 1
    doc.setFillColor(255, 255, 255);
    doc.rect(sx, y, subCols[1], subRowH, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...TEXT_DARK);
    doc.text(doc.splitTextToSize(v1, subCols[1] - 8)[0] as string, sx + 5, y + 12.5);
    sx += subCols[1];

    // Label 2 (Gray bg, white bold text)
    doc.setFillColor(...SIGNOFF_GRAY);
    doc.rect(sx, y, subCols[2], subRowH, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text(l2, sx + 5, y + 12.5);
    sx += subCols[2];

    // Value 2
    doc.setFillColor(255, 255, 255);
    doc.rect(sx, y, subCols[3], subRowH, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...TEXT_DARK);
    doc.text(doc.splitTextToSize(v2, subCols[3] - 8)[0] as string, sx + 5, y + 12.5);

    y += subRowH;
  });

  y += 26;

  // REFERENCES (Red Italic matching attached official template)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...REF_RED);
  doc.text('REFERENCES:', margin, y);
  y += 11;

  const refs = [
    '- NDRRMC Report Development Workshop – Forms I and II',
    '- ASEAN-ERAT Daily Assessment Form for ARF DIREX',
    '- ASEAN RDANA Manual Quick Reference Guide December 2008',
    '- Initial Needs Assessment Checklist (INAC)- Version 06/05/10',
    '- Emergency Response Integration Center (ERIC) Form 1, Form 2',
    '- Philippines HCT Rapid Needs Assessment Form',
  ];
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.2);
  refs.forEach((ref) => {
    doc.text(ref, margin, y);
    y += 10.5;
  });

  drawPageFooter(doc, pageWidth, pageHeight, margin, 4, true);
}

export function buildRdanaPdfDocument(options: {
  disasterLabel: string;
  disasterId?: string | null;
  forms: RdanaFormEntry[];
}): BuiltRdanaPdf | null {
  const submittedForms = options.forms.filter(
    (entry) => entry.status === 'submitted' && entry.data
  );
  if (submittedForms.length === 0) return null;

  const doc = new jsPDF({ unit: 'pt', format: 'a4' });

  submittedForms.forEach((entry, index) => {
    if (!entry.data) return;
    renderOfficialRdanaPages(doc, entry, entry.data, index > 0);
  });

  const safeSlug = (options.disasterId || options.disasterLabel || 'report')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const fileName = `cebu-pdrrmo-rdana-${safeSlug || 'report'}.pdf`;
  const blob = doc.output('blob');
  const blobUrl = URL.createObjectURL(blob);

  return { doc, blob, blobUrl, fileName };
}

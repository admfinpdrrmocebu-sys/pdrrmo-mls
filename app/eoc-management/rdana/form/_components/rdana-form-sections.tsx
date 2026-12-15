'use client';

import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { RdanaCardSelect } from './rdana-card-select';
import { RdanaDateTimePicker } from './rdana-date-time-picker';
import { RdanaNumberInput } from './rdana-number-input';
import type { RdanaFormErrors } from './rdana-validation';
import {
  ACCESS_MODE_OPTIONS,
  COMM_CHANNEL_OPTIONS,
  LIVELIHOOD_OPTIONS,
  RDANA_CEBU_LGU_OPTIONS,
  RDANA_DISASTER_TYPE_OPTIONS,
  RDANA_PROVINCE_OPTIONS,
  RDANA_REGION_OPTIONS,
  VULNERABLE_GROUP_OPTIONS,
  type EvacuationCenterRow,
  type RdanaFormData,
  type ReliefAssistanceRow,
} from '../../_components/rdana-types';

interface RdanaFormSectionsProps {
  currentSection: number;
  data: RdanaFormData;
  isDark: boolean;
  readOnly: boolean;
  errors: RdanaFormErrors;
  onChange: <K extends keyof RdanaFormData>(
    key: K,
    value: RdanaFormData[K]
  ) => void;
}

export function RdanaFormSections({
  currentSection,
  data,
  isDark,
  readOnly,
  errors,
  onChange,
}: RdanaFormSectionsProps) {
  const headingClass = `text-lg sm:text-xl font-semibold mb-4 pb-2 border-b ${
    isDark
      ? 'text-sky-300 border-[#1E293B]'
      : 'text-[#003594] border-[#e2e8f0]'
  }`;

  const labelClass = `text-xs font-medium ${
    isDark ? 'text-slate-200' : 'text-[#191b23]'
  }`;

  const subLabelClass = `text-[11px] font-medium ${
    isDark ? 'text-slate-400' : 'text-[#434654]'
  }`;

  const inputClass = `w-full rounded-full border px-4 py-2.5 text-sm outline-none transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
    isDark
      ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-[#004AC6] focus:ring-2 focus:ring-[#004AC6]/25'
      : 'bg-white border-[#e2e8f0] text-[#191b23] placeholder:text-[#434654]/60 focus:border-[#003594] focus:ring-2 focus:ring-[#003594]/15'
  }`;

  const textareaClass = `w-full rounded-2xl border p-4 text-sm outline-none transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
    isDark
      ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-[#004AC6] focus:ring-2 focus:ring-[#004AC6]/25'
      : 'bg-white border-[#e2e8f0] text-[#191b23] placeholder:text-[#434654]/60 focus:border-[#003594] focus:ring-2 focus:ring-[#003594]/15'
  }`;

  const tableInputClass = `w-full rounded-full border px-3 py-1.5 text-sm outline-none transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
    isDark
      ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-[#004AC6]'
      : 'bg-white border-[#e2e8f0] text-[#191b23] placeholder:text-[#434654]/60 focus:border-[#003594]'
  }`;

  const radioWrapClass = `inline-flex items-center gap-2 text-sm cursor-pointer select-none ${
    isDark ? 'text-slate-200' : 'text-[#191b23]'
  }`;

  const toggleMultiValue = (
    field: 'accessModes' | 'commChannels' | 'vulnerableGroups' | 'livelihoodsAffected',
    option: string
  ) => {
    const list = data[field];
    const next = list.includes(option)
      ? list.filter((item) => item !== option)
      : [...list, option];
    onChange(field, next);
  };

  const renderRadioOptions = <T extends string>(
    name: string,
    value: T | '',
    options: readonly { value: T; label: string }[],
    onSelect: (val: T) => void
  ) => (
    <div className="flex flex-wrap gap-4 pt-1">
      {options.map((opt) => (
        <label key={opt.value} className={radioWrapClass}>
          <input
            type="radio"
            name={name}
            value={opt.value}
            checked={value === opt.value}
            disabled={readOnly}
            onChange={() => onSelect(opt.value)}
            className="w-4 h-4 accent-[#004ac6] cursor-pointer"
          />
          <span>{opt.label}</span>
        </label>
      ))}
    </div>
  );

  const renderCheckboxOptions = (
    field: 'accessModes' | 'commChannels' | 'vulnerableGroups' | 'livelihoodsAffected',
    options: readonly string[]
  ) => (
    <div className="flex flex-wrap gap-3.5 pt-1">
      {options.map((option) => (
        <label key={option} className={radioWrapClass}>
          <input
            type="checkbox"
            checked={data[field].includes(option)}
            disabled={readOnly}
            onChange={() => toggleMultiValue(field, option)}
            className="w-4 h-4 rounded accent-[#004ac6] cursor-pointer"
          />
          <span>{option}</span>
        </label>
      ))}
    </div>
  );

  const renderFieldError = (message?: string) =>
    message ? (
      <span className="text-xs font-medium text-rose-500 pl-1">{message}</span>
    ) : null;

  // SECTION 1: Profile of the Disaster & RDANA Mission
  if (currentSection === 1) {
    return (
      <div className="flex flex-col gap-8">
        {/* 1.1 EMERGENCY OPERATION */}
        <div>
          <h3 className={headingClass}>1.1 EMERGENCY OPERATION</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="rdana-op-name" className={labelClass}>
                1.1.1 Name of Operation/Event <span className="text-rose-500">*</span>
              </label>
              <input
                id="rdana-op-name"
                type="text"
                disabled={readOnly}
                value={data.operationName}
                onChange={(e) => onChange('operationName', e.target.value)}
                placeholder="Enter operation or event name"
                className={inputClass}
              />
              {renderFieldError(errors.operationName)}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="rdana-disaster-type" className={labelClass}>
                1.1.2 Type of Disaster/Event <span className="text-rose-500">*</span>
              </label>
              <RdanaCardSelect
                id="rdana-disaster-type"
                ariaLabel="Type of Disaster or Event"
                isDark={isDark}
                disabled={readOnly}
                value={data.disasterType}
                options={RDANA_DISASTER_TYPE_OPTIONS.map((opt) => ({
                  value: opt,
                  label: opt,
                }))}
                onChange={(val) => onChange('disasterType', val)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="rdana-event-dt" className={labelClass}>
                1.1.3 Date and Time of Event <span className="text-rose-500">*</span>
              </label>
              <RdanaDateTimePicker
                id="rdana-event-dt"
                ariaLabel="Date and Time of Event"
                isDark={isDark}
                disabled={readOnly}
                value={data.eventDateTime}
                hasError={Boolean(errors.eventDateTime)}
                onChange={(val) => onChange('eventDateTime', val)}
              />
              {renderFieldError(errors.eventDateTime)}
            </div>
          </div>
        </div>

        {/* 1.2 RDANA MISSION */}
        <div>
          <h3 className={headingClass}>1.2 RDANA MISSION</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="rdana-region" className={labelClass}>
                1.2.1 Region <span className="text-rose-500">*</span>
              </label>
              <RdanaCardSelect
                id="rdana-region"
                ariaLabel="Region"
                isDark={isDark}
                disabled={readOnly}
                value={data.region}
                options={RDANA_REGION_OPTIONS.map((opt) => ({
                  value: opt,
                  label: opt,
                }))}
                onChange={(val) => onChange('region', val)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="rdana-province" className={labelClass}>
                1.2.2 Province <span className="text-rose-500">*</span>
              </label>
              <RdanaCardSelect
                id="rdana-province"
                ariaLabel="Province"
                isDark={isDark}
                disabled={readOnly}
                value={data.province}
                options={RDANA_PROVINCE_OPTIONS.map((opt) => ({
                  value: opt,
                  label: opt,
                }))}
                onChange={(val) => onChange('province', val)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="rdana-lgu" className={labelClass}>
                1.2.3 City/Municipality <span className="text-rose-500">*</span>
              </label>
              <RdanaCardSelect
                id="rdana-lgu"
                ariaLabel="City or Municipality"
                isDark={isDark}
                disabled={readOnly}
                value={data.cityMunicipality}
                placeholder="Select City/Municipality"
                hasError={Boolean(errors.cityMunicipality)}
                options={RDANA_CEBU_LGU_OPTIONS.map((lgu) => ({
                  value: lgu,
                  label: lgu,
                }))}
                onChange={(val) => onChange('cityMunicipality', val)}
              />
              {renderFieldError(errors.cityMunicipality)}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="rdana-barangay" className={labelClass}>
                1.2.4 Barangay <span className="text-rose-500">*</span>
              </label>
              <input
                id="rdana-barangay"
                type="text"
                disabled={readOnly}
                value={data.barangay}
                onChange={(e) => onChange('barangay', e.target.value)}
                placeholder="Enter Barangay (e.g., Biasong, Poblacion)"
                className={inputClass}
              />
              {renderFieldError(errors.barangay)}
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="rdana-sitio" className={labelClass}>
                1.2.5 Sitio/Purok
              </label>
              <input
                id="rdana-sitio"
                type="text"
                disabled={readOnly}
                value={data.sitioPurok}
                onChange={(e) => onChange('sitioPurok', e.target.value)}
                placeholder="e.g., Purok Kalabasa"
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className={labelClass}>1.2.6 GPS Coordinate (Lat / Long)</span>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  aria-label="GPS Latitude"
                  disabled={readOnly}
                  value={data.gpsLatitude}
                  onChange={(e) => onChange('gpsLatitude', e.target.value)}
                  placeholder="Latitude (e.g., 10.2447)"
                  className={inputClass}
                />
                <input
                  type="text"
                  aria-label="GPS Longitude"
                  disabled={readOnly}
                  value={data.gpsLongitude}
                  onChange={(e) => onChange('gpsLongitude', e.target.value)}
                  placeholder="Longitude (e.g., 123.8494)"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="rdana-mission-dt" className={labelClass}>
                1.2.7 Date and Time of RDANA <span className="text-rose-500">*</span>
              </label>
              <RdanaDateTimePicker
                id="rdana-mission-dt"
                ariaLabel="Date and Time of RDANA"
                isDark={isDark}
                disabled={readOnly}
                value={data.rdanaDateTime}
                hasError={Boolean(errors.rdanaDateTime)}
                onChange={(val) => onChange('rdanaDateTime', val)}
              />
              {renderFieldError(errors.rdanaDateTime)}
            </div>
          </div>
        </div>

        {/* 1.3 LOCAL AUTHORITIES/PERSONS INTERVIEWED */}
        <div>
          <h3 className={headingClass}>1.3 LOCAL AUTHORITIES/PERSONS INTERVIEWED</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="rdana-int-name" className={labelClass}>
                1.3.1 Name
              </label>
              <input
                id="rdana-int-name"
                type="text"
                disabled={readOnly}
                value={data.intervieweeName}
                onChange={(e) => onChange('intervieweeName', e.target.value)}
                placeholder="Full name of interviewee"
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="rdana-int-age" className={labelClass}>
                1.3.2 Age
              </label>
              <input
                id="rdana-int-age"
                type="text"
                inputMode="numeric"
                maxLength={3}
                disabled={readOnly}
                value={data.intervieweeAge}
                onChange={(e) =>
                  onChange('intervieweeAge', e.target.value.replace(/\D/g, ''))
                }
                placeholder="Age"
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="rdana-int-office" className={labelClass}>
                1.3.3 Office/Organization
              </label>
              <input
                id="rdana-int-office"
                type="text"
                disabled={readOnly}
                value={data.intervieweeOffice}
                onChange={(e) => onChange('intervieweeOffice', e.target.value)}
                placeholder="e.g., Barangay DRRMC"
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="rdana-int-designation" className={labelClass}>
                1.3.4 Designation
              </label>
              <input
                id="rdana-int-designation"
                type="text"
                disabled={readOnly}
                value={data.intervieweeDesignation}
                onChange={(e) => onChange('intervieweeDesignation', e.target.value)}
                placeholder="e.g., Barangay Captain"
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="rdana-int-phone" className={labelClass}>
                1.3.5 Phone number
              </label>
              <input
                id="rdana-int-phone"
                type="tel"
                disabled={readOnly}
                value={data.intervieweePhone}
                onChange={(e) => onChange('intervieweePhone', e.target.value)}
                placeholder="+63 9XX XXX XXXX"
                className={inputClass}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="rdana-int-email" className={labelClass}>
                1.3.6 Email
              </label>
              <input
                id="rdana-int-email"
                type="email"
                disabled={readOnly}
                value={data.intervieweeEmail}
                onChange={(e) => onChange('intervieweeEmail', e.target.value)}
                placeholder="name@example.gov.ph"
                className={inputClass}
              />
            </div>
          </div>
        </div>

        {/* 1.4 SUMMARY DESCRIPTION */}
        <div>
          <h3 className={headingClass}>
            1.4 SUMMARY DESCRIPTION OF DISASTER / INCIDENT (IMPACT AND LOCATION)
          </h3>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rdana-summary" className={labelClass}>
              1.4 Summary Description <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="rdana-summary"
              rows={4}
              disabled={readOnly}
              value={data.summaryDescription}
              onChange={(e) => onChange('summaryDescription', e.target.value)}
              placeholder="Provide a concise overview of the incident's immediate impact, affected areas, and key observations..."
              className={textareaClass}
            />
            {renderFieldError(errors.summaryDescription)}
          </div>
        </div>
      </div>
    );
  }

  // SECTION 2: Initial Impact (Demographics)
  if (currentSection === 2) {
    const totalDisplaced =
      (Number(data.displacedInsideEc) || 0) +
      (Number(data.displacedOutsideEc) || 0);
    const totalCasualties =
      (Number(data.casualtiesDead) || 0) +
      (Number(data.casualtiesInjured) || 0) +
      (Number(data.casualtiesMissing) || 0);

    const cardClass = `p-5 rounded-2xl border flex flex-col gap-3.5 ${
      isDark
        ? 'bg-slate-900/60 border-[#1E293B]'
        : 'bg-[#f3f3fd] border-[#e2e8f0]'
    }`;

    return (
      <div className="flex flex-col gap-6">
        <div
          className={`flex items-center justify-between border-b pb-2 ${
            isDark ? 'border-[#1E293B]' : 'border-[#e2e8f0]'
          }`}
        >
          <h3
            className={`text-lg sm:text-xl font-semibold ${
              isDark ? 'text-sky-300' : 'text-[#003594]'
            }`}
          >
            2. Initial Impact (Demographics)
          </h3>
          <span
            className={`text-xs font-medium ${
              isDark ? 'text-slate-400' : 'text-[#434654]'
            }`}
          >
            Totals auto-calculate
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Affected Population */}
          <div className={cardClass}>
            <span
              className={`text-xs font-semibold ${
                isDark ? 'text-sky-300' : 'text-[#003594]'
              }`}
            >
              Affected Population
            </span>
            <div className="flex flex-col gap-1">
              <label htmlFor="rdana-aff-fam" className={subLabelClass}>
                Affected Families
              </label>
              <RdanaNumberInput
                id="rdana-aff-fam"
                disabled={readOnly}
                value={data.affectedFamilies}
                onChange={(val) => onChange('affectedFamilies', val)}
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="rdana-aff-per" className={subLabelClass}>
                Affected Persons
              </label>
              <RdanaNumberInput
                id="rdana-aff-per"
                disabled={readOnly}
                value={data.affectedPersons}
                onChange={(val) => onChange('affectedPersons', val)}
                className={inputClass}
              />
            </div>
            <div
              className={`pt-2.5 mt-auto border-t flex justify-between items-center gap-2 ${
                isDark ? 'border-[#1E293B]' : 'border-[#e2e8f0]'
              }`}
            >
              <span className="text-xs font-semibold">Total Affected:</span>
              <span
                className={`text-sm sm:text-base font-bold tabular-nums text-right ${
                  isDark ? 'text-sky-300' : 'text-[#003594]'
                }`}
              >
                {data.affectedFamilies.toLocaleString()} Fam ·{' '}
                {data.affectedPersons.toLocaleString()} Persons
              </span>
            </div>
          </div>

          {/* Displaced Population */}
          <div className={cardClass}>
            <span
              className={`text-xs font-semibold ${
                isDark ? 'text-sky-300' : 'text-[#003594]'
              }`}
            >
              Displaced Population
            </span>
            <div className="flex flex-col gap-1">
              <label htmlFor="rdana-disp-in" className={subLabelClass}>
                Inside Evacuation Centers (Persons)
              </label>
              <RdanaNumberInput
                id="rdana-disp-in"
                disabled={readOnly}
                value={data.displacedInsideEc}
                onChange={(val) => onChange('displacedInsideEc', val)}
                className={inputClass}
              />
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="rdana-disp-out" className={subLabelClass}>
                Outside Evacuation Centers (Persons)
              </label>
              <RdanaNumberInput
                id="rdana-disp-out"
                disabled={readOnly}
                value={data.displacedOutsideEc}
                onChange={(val) => onChange('displacedOutsideEc', val)}
                className={inputClass}
              />
            </div>
            <div
              className={`pt-2.5 mt-auto border-t flex justify-between items-center ${
                isDark ? 'border-[#1E293B]' : 'border-[#e2e8f0]'
              }`}
            >
              <span className="text-xs font-semibold">Total Displaced:</span>
              <span
                className={`text-lg font-bold tabular-nums ${
                  isDark ? 'text-sky-300' : 'text-[#003594]'
                }`}
              >
                {totalDisplaced.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Casualties */}
          <div className={cardClass}>
            <span className="text-xs font-semibold text-rose-500">
              Casualties
            </span>
            <div className="grid grid-cols-3 gap-2">
              <div className="flex flex-col gap-1">
                <label htmlFor="rdana-cas-dead" className={subLabelClass}>
                  Dead
                </label>
                <RdanaNumberInput
                  id="rdana-cas-dead"
                  disabled={readOnly}
                  value={data.casualtiesDead}
                  onChange={(val) => onChange('casualtiesDead', val)}
                  className={`${inputClass} px-3`}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="rdana-cas-inj" className={subLabelClass}>
                  Injured
                </label>
                <RdanaNumberInput
                  id="rdana-cas-inj"
                  disabled={readOnly}
                  value={data.casualtiesInjured}
                  onChange={(val) => onChange('casualtiesInjured', val)}
                  className={`${inputClass} px-3`}
                />
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="rdana-cas-miss" className={subLabelClass}>
                  Missing
                </label>
                <RdanaNumberInput
                  id="rdana-cas-miss"
                  disabled={readOnly}
                  value={data.casualtiesMissing}
                  onChange={(val) => onChange('casualtiesMissing', val)}
                  className={`${inputClass} px-3`}
                />
              </div>
            </div>
            <div
              className={`pt-2.5 mt-auto border-t flex justify-between items-center ${
                isDark ? 'border-[#1E293B]' : 'border-[#e2e8f0]'
              }`}
            >
              <span className="text-xs font-semibold">Total Casualties:</span>
              <span className="text-lg font-bold tabular-nums text-rose-500">
                {totalCasualties.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // SECTION 3: Accessibility
  if (currentSection === 3) {
    return (
      <div>
        <h3 className={headingClass}>3. Accessibility</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col gap-2">
            <span className={labelClass}>
              Is the affected area accessible by land?{' '}
              <span className="text-rose-500">*</span>
            </span>
            {renderRadioOptions(
              'acc_land',
              data.landAccessible,
              [
                { value: 'yes', label: 'Yes, Passable' },
                { value: 'partial', label: 'Partially Passable' },
                { value: 'no', label: 'Impassable' },
              ],
              (val) => onChange('landAccessible', val)
            )}
            {renderFieldError(errors.landAccessible)}
          </div>

          <div className="flex flex-col gap-2">
            <span className={labelClass}>Mode of Access Available</span>
            {renderCheckboxOptions('accessModes', ACCESS_MODE_OPTIONS)}
          </div>

          <div className="md:col-span-2 flex flex-col gap-1.5">
            <label htmlFor="rdana-acc-remarks" className={labelClass}>
              Others / Road Obstruction Remarks
            </label>
            <input
              id="rdana-acc-remarks"
              type="text"
              disabled={readOnly}
              value={data.accessibilityRemarks}
              onChange={(e) => onChange('accessibilityRemarks', e.target.value)}
              placeholder="Specify blocked roads, damaged bridges, etc."
              className={inputClass}
            />
          </div>
        </div>
      </div>
    );
  }

  // SECTION 4: Power or Electricity
  if (currentSection === 4) {
    return (
      <div>
        <h3 className={headingClass}>4. Power or Electricity</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col gap-2">
            <span className={labelClass}>
              Current Power Status <span className="text-rose-500">*</span>
            </span>
            {renderRadioOptions(
              'power_status',
              data.powerStatus,
              [
                { value: 'normal', label: 'Normal' },
                { value: 'intermittent', label: 'Intermittent' },
                { value: 'outage', label: 'Total Outage' },
              ],
              (val) => onChange('powerStatus', val)
            )}
            {renderFieldError(errors.powerStatus)}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="rdana-power-pct" className={labelClass}>
              Estimated % of Area Without Power
            </label>
            <input
              id="rdana-power-pct"
              type="text"
              inputMode="numeric"
              maxLength={3}
              disabled={readOnly}
              value={data.percentWithoutPower}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, '');
                if (digits === '') {
                  onChange('percentWithoutPower', '');
                  return;
                }
                const clamped = Math.min(100, parseInt(digits, 10));
                onChange('percentWithoutPower', String(clamped));
              }}
              placeholder="0 - 100%"
              className={inputClass}
            />
          </div>
        </div>
      </div>
    );
  }

  // SECTION 5: Communications
  if (currentSection === 5) {
    return (
      <div>
        <h3 className={headingClass}>5. Communications</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col gap-2">
            <span className={labelClass}>Available Communication Channels</span>
            {renderCheckboxOptions('commChannels', COMM_CHANNEL_OPTIONS)}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="rdana-comm-other" className={labelClass}>
              Others (Specify)
            </label>
            <input
              id="rdana-comm-other"
              type="text"
              disabled={readOnly}
              value={data.commOtherRemarks}
              onChange={(e) => onChange('commOtherRemarks', e.target.value)}
              placeholder="Other communication notes"
              className={inputClass}
            />
          </div>
        </div>
      </div>
    );
  }

  // SECTION 6: Evacuation Center Details (Repeatable Table)
  if (currentSection === 6) {
    const updateEcRow = (
      id: string,
      patch: Partial<EvacuationCenterRow>
    ) => {
      onChange(
        'evacuationCenters',
        data.evacuationCenters.map((row) =>
          row.id === id ? { ...row, ...patch } : row
        )
      );
    };

    const addEcRow = () => {
      onChange('evacuationCenters', [
        ...data.evacuationCenters,
        {
          id: `ec-${Date.now()}-${data.evacuationCenters.length + 1}`,
          name: '',
          barangay: '',
          families: 0,
          persons: 0,
          status: 'Active',
        },
      ]);
    };

    const removeEcRow = (id: string) => {
      if (data.evacuationCenters.length <= 1) return;
      onChange(
        'evacuationCenters',
        data.evacuationCenters.filter((row) => row.id !== id)
      );
    };

    return (
      <div>
        <div
          className={`flex flex-wrap items-center justify-between gap-3 mb-4 pb-2 border-b ${
            isDark ? 'border-[#1E293B]' : 'border-[#e2e8f0]'
          }`}
        >
          <h3
            className={`text-lg sm:text-xl font-semibold ${
              isDark ? 'text-sky-300' : 'text-[#003594]'
            }`}
          >
            6. Evacuation Center Details
          </h3>
          {!readOnly && (
            <button
              type="button"
              onClick={addEcRow}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                isDark
                  ? 'bg-[#004AC6]/25 text-sky-300 hover:bg-[#004ac6] hover:text-white'
                  : 'bg-[#e7eeff] text-[#003594] hover:bg-[#003594] hover:text-white'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Evacuation Center</span>
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr
                className={`border-b text-xs font-semibold ${
                  isDark
                    ? 'border-[#1E293B] text-slate-400'
                    : 'border-[#e2e8f0] text-[#434654]'
                }`}
              >
                <th className="py-3 px-2">Name of Evacuation Center</th>
                <th className="py-3 px-2">Barangay</th>
                <th className="py-3 px-2 w-28">Families</th>
                <th className="py-3 px-2 w-28">Persons</th>
                <th className="py-3 px-2 w-32">Status</th>
                {!readOnly && <th className="py-3 px-2 w-12 text-right"> </th>}
              </tr>
            </thead>
            <tbody
              className={`divide-y ${
                isDark ? 'divide-[#1E293B]' : 'divide-[#e2e8f0]'
              }`}
            >
              {data.evacuationCenters.map((row) => (
                <tr key={row.id}>
                  <td className="py-2.5 px-2">
                    <input
                      type="text"
                      disabled={readOnly}
                      value={row.name}
                      onChange={(e) => updateEcRow(row.id, { name: e.target.value })}
                      placeholder="e.g., Talisay Sports Complex"
                      className={tableInputClass}
                    />
                  </td>
                  <td className="py-2.5 px-2">
                    <input
                      type="text"
                      disabled={readOnly}
                      value={row.barangay}
                      onChange={(e) =>
                        updateEcRow(row.id, { barangay: e.target.value })
                      }
                      placeholder="Barangay"
                      className={tableInputClass}
                    />
                  </td>
                  <td className="py-2.5 px-2">
                    <RdanaNumberInput
                      ariaLabel="Evacuation center families"
                      disabled={readOnly}
                      value={row.families}
                      onChange={(val) => updateEcRow(row.id, { families: val })}
                      className={tableInputClass}
                    />
                  </td>
                  <td className="py-2.5 px-2">
                    <RdanaNumberInput
                      ariaLabel="Evacuation center persons"
                      disabled={readOnly}
                      value={row.persons}
                      onChange={(val) => updateEcRow(row.id, { persons: val })}
                      className={tableInputClass}
                    />
                  </td>
                  <td className="py-2.5 px-2">
                    <RdanaCardSelect
                      ariaLabel="Evacuation center status"
                      isDark={isDark}
                      disabled={readOnly}
                      size="compact"
                      minMenuWidth={132}
                      value={row.status}
                      options={[
                        { value: 'Active', label: 'Active' },
                        { value: 'Full', label: 'Full' },
                        { value: 'Closed', label: 'Closed' },
                      ]}
                      onChange={(val) =>
                        updateEcRow(row.id, {
                          status: val as EvacuationCenterRow['status'],
                        })
                      }
                    />
                  </td>
                  {!readOnly && (
                    <td className="py-2.5 px-2 text-right">
                      <button
                        type="button"
                        disabled={data.evacuationCenters.length <= 1}
                        onClick={() => removeEcRow(row.id)}
                        aria-label="Remove evacuation center row"
                        className="p-1.5 rounded-full text-rose-500 hover:bg-rose-500/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // SECTION 7: Relief Assistance (Repeatable Table)
  if (currentSection === 7) {
    const updateReliefRow = (
      id: string,
      patch: Partial<ReliefAssistanceRow>
    ) => {
      onChange(
        'reliefAssistance',
        data.reliefAssistance.map((row) =>
          row.id === id ? { ...row, ...patch } : row
        )
      );
    };

    const addReliefRow = () => {
      onChange('reliefAssistance', [
        ...data.reliefAssistance,
        {
          id: `relief-${Date.now()}-${data.reliefAssistance.length + 1}`,
          assistanceType: '',
          sourceAgency: '',
          quantity: 0,
          unit: '',
        },
      ]);
    };

    const removeReliefRow = (id: string) => {
      if (data.reliefAssistance.length <= 1) return;
      onChange(
        'reliefAssistance',
        data.reliefAssistance.filter((row) => row.id !== id)
      );
    };

    return (
      <div>
        <div
          className={`flex flex-wrap items-center justify-between gap-3 mb-4 pb-2 border-b ${
            isDark ? 'border-[#1E293B]' : 'border-[#e2e8f0]'
          }`}
        >
          <h3
            className={`text-lg sm:text-xl font-semibold ${
              isDark ? 'text-sky-300' : 'text-[#003594]'
            }`}
          >
            7. Relief Assistance
          </h3>
          {!readOnly && (
            <button
              type="button"
              onClick={addReliefRow}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                isDark
                  ? 'bg-[#004AC6]/25 text-sky-300 hover:bg-[#004ac6] hover:text-white'
                  : 'bg-[#e7eeff] text-[#003594] hover:bg-[#003594] hover:text-white'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Relief Item</span>
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr
                className={`border-b text-xs font-semibold ${
                  isDark
                    ? 'border-[#1E293B] text-slate-400'
                    : 'border-[#e2e8f0] text-[#434654]'
                }`}
              >
                <th className="py-3 px-2">Assistance Type</th>
                <th className="py-3 px-2">Source / Agency</th>
                <th className="py-3 px-2 w-32">Quantity</th>
                <th className="py-3 px-2 w-36">Unit</th>
                {!readOnly && <th className="py-3 px-2 w-12 text-right"> </th>}
              </tr>
            </thead>
            <tbody
              className={`divide-y ${
                isDark ? 'divide-[#1E293B]' : 'divide-[#e2e8f0]'
              }`}
            >
              {data.reliefAssistance.map((row) => (
                <tr key={row.id}>
                  <td className="py-2.5 px-2">
                    <input
                      type="text"
                      disabled={readOnly}
                      value={row.assistanceType}
                      onChange={(e) =>
                        updateReliefRow(row.id, { assistanceType: e.target.value })
                      }
                      placeholder="e.g., Family Food Packs"
                      className={tableInputClass}
                    />
                  </td>
                  <td className="py-2.5 px-2">
                    <input
                      type="text"
                      disabled={readOnly}
                      value={row.sourceAgency}
                      onChange={(e) =>
                        updateReliefRow(row.id, { sourceAgency: e.target.value })
                      }
                      placeholder="e.g., DSWD / PDRRMO"
                      className={tableInputClass}
                    />
                  </td>
                  <td className="py-2.5 px-2">
                    <RdanaNumberInput
                      ariaLabel="Relief item quantity"
                      disabled={readOnly}
                      value={row.quantity}
                      onChange={(val) => updateReliefRow(row.id, { quantity: val })}
                      className={tableInputClass}
                    />
                  </td>
                  <td className="py-2.5 px-2">
                    <input
                      type="text"
                      disabled={readOnly}
                      value={row.unit}
                      onChange={(e) =>
                        updateReliefRow(row.id, { unit: e.target.value })
                      }
                      placeholder="Packs / Boxes"
                      className={tableInputClass}
                    />
                  </td>
                  {!readOnly && (
                    <td className="py-2.5 px-2 text-right">
                      <button
                        type="button"
                        disabled={data.reliefAssistance.length <= 1}
                        onClick={() => removeReliefRow(row.id)}
                        aria-label="Remove relief assistance row"
                        className="p-1.5 rounded-full text-rose-500 hover:bg-rose-500/10 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // SECTION 8: Search-Rescue-Retrieval
  if (currentSection === 8) {
    return (
      <div>
        <h3 className={headingClass}>8. Search-Rescue-Retrieval</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col gap-2">
            <span className={labelClass}>
              Is SRR still needed? <span className="text-rose-500">*</span>
            </span>
            {renderRadioOptions(
              'srr_needed',
              data.srrNeeded,
              [
                { value: 'yes', label: 'Yes' },
                { value: 'no', label: 'No' },
              ],
              (val) => onChange('srrNeeded', val)
            )}
            {renderFieldError(errors.srrNeeded)}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rdana-srr-remarks" className={labelClass}>
              Priority Needs / Remarks
            </label>
            <input
              id="rdana-srr-remarks"
              type="text"
              disabled={readOnly}
              value={data.srrRemarks}
              onChange={(e) => onChange('srrRemarks', e.target.value)}
              placeholder="Specify SRR teams or equipment needed"
              className={inputClass}
            />
          </div>
        </div>
      </div>
    );
  }

  // SECTION 9: Law and Order
  if (currentSection === 9) {
    return (
      <div>
        <h3 className={headingClass}>9. Law and Order</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col gap-2">
            <span className={labelClass}>
              Security Situation <span className="text-rose-500">*</span>
            </span>
            {renderRadioOptions(
              'law_status',
              data.lawOrderStatus,
              [
                { value: 'stable', label: 'Stable' },
                { value: 'tense', label: 'Tense / Needs Augmentation' },
              ],
              (val) => onChange('lawOrderStatus', val)
            )}
            {renderFieldError(errors.lawOrderStatus)}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rdana-law-remarks" className={labelClass}>
              Remarks
            </label>
            <input
              id="rdana-law-remarks"
              type="text"
              disabled={readOnly}
              value={data.lawOrderRemarks}
              onChange={(e) => onChange('lawOrderRemarks', e.target.value)}
              placeholder="PNP / AFP / Tanod presence"
              className={inputClass}
            />
          </div>
        </div>
      </div>
    );
  }

  // SECTION 10: Shelter
  if (currentSection === 10) {
    return (
      <div>
        <h3 className={headingClass}>10. Shelter</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rdana-houses-total" className={labelClass}>
              Totally Damaged Houses
            </label>
            <RdanaNumberInput
              id="rdana-houses-total"
              disabled={readOnly}
              value={data.housesTotallyDamaged}
              onChange={(val) => onChange('housesTotallyDamaged', val)}
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rdana-houses-partial" className={labelClass}>
              Partially Damaged Houses
            </label>
            <RdanaNumberInput
              id="rdana-houses-partial"
              disabled={readOnly}
              value={data.housesPartiallyDamaged}
              onChange={(val) => onChange('housesPartiallyDamaged', val)}
              className={inputClass}
            />
          </div>
        </div>
      </div>
    );
  }

  // SECTION 11: Food Security
  if (currentSection === 11) {
    return (
      <div>
        <h3 className={headingClass}>11. Food Security</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col gap-2">
            <span className={labelClass}>
              Food Supply Sufficiency <span className="text-rose-500">*</span>
            </span>
            {renderRadioOptions(
              'food_sec',
              data.foodSufficiency,
              [
                { value: 'sufficient', label: 'Sufficient (3+ days)' },
                { value: 'critical', label: 'Critical' },
              ],
              (val) => onChange('foodSufficiency', val)
            )}
            {renderFieldError(errors.foodSufficiency)}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rdana-food-needs" className={labelClass}>
              Immediate Food Needs
            </label>
            <input
              id="rdana-food-needs"
              type="text"
              disabled={readOnly}
              value={data.foodNeeds}
              onChange={(e) => onChange('foodNeeds', e.target.value)}
              placeholder="e.g., Rice, canned goods, infant formula"
              className={inputClass}
            />
          </div>
        </div>
      </div>
    );
  }

  // SECTION 12: Water Supply
  if (currentSection === 12) {
    return (
      <div>
        <h3 className={headingClass}>12. Water Supply</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col gap-2">
            <span className={labelClass}>
              Potable Water Available? <span className="text-rose-500">*</span>
            </span>
            {renderRadioOptions(
              'water_avail',
              data.potableWaterAvailable,
              [
                { value: 'yes', label: 'Yes' },
                { value: 'no', label: 'No' },
              ],
              (val) => onChange('potableWaterAvailable', val)
            )}
            {renderFieldError(errors.potableWaterAvailable)}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rdana-water-needs" className={labelClass}>
              Water Source / Needs
            </label>
            <input
              id="rdana-water-needs"
              type="text"
              disabled={readOnly}
              value={data.waterSourceNeeds}
              onChange={(e) => onChange('waterSourceNeeds', e.target.value)}
              placeholder="Water filtration, water trucking"
              className={inputClass}
            />
          </div>
        </div>
      </div>
    );
  }

  // SECTION 13: Sanitation
  if (currentSection === 13) {
    return (
      <div>
        <h3 className={headingClass}>13. Sanitation</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col gap-2">
            <span className={labelClass}>
              Functional Toilets Available?{' '}
              <span className="text-rose-500">*</span>
            </span>
            {renderRadioOptions(
              'san_toilets',
              data.functionalToiletsAvailable,
              [
                { value: 'yes', label: 'Yes' },
                { value: 'insufficient', label: 'Insufficient' },
              ],
              (val) => onChange('functionalToiletsAvailable', val)
            )}
            {renderFieldError(errors.functionalToiletsAvailable)}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rdana-wash-needs" className={labelClass}>
              WASH Needs
            </label>
            <input
              id="rdana-wash-needs"
              type="text"
              disabled={readOnly}
              value={data.washNeeds}
              onChange={(e) => onChange('washNeeds', e.target.value)}
              placeholder="Hygiene kits, portalets"
              className={inputClass}
            />
          </div>
        </div>
      </div>
    );
  }

  // SECTION 14: Health
  if (currentSection === 14) {
    return (
      <div>
        <h3 className={headingClass}>14. Health</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col gap-2">
            <span className={labelClass}>
              Health Facilities Functional?{' '}
              <span className="text-rose-500">*</span>
            </span>
            {renderRadioOptions(
              'health_func',
              data.healthFacilitiesFunctional,
              [
                { value: 'yes', label: 'Yes' },
                { value: 'damaged', label: 'Damaged / Closed' },
              ],
              (val) => onChange('healthFacilitiesFunctional', val)
            )}
            {renderFieldError(errors.healthFacilitiesFunctional)}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rdana-med-needs" className={labelClass}>
              Immediate Medical Needs
            </label>
            <input
              id="rdana-med-needs"
              type="text"
              disabled={readOnly}
              value={data.medicalNeeds}
              onChange={(e) => onChange('medicalNeeds', e.target.value)}
              placeholder="Medicines, medical teams"
              className={inputClass}
            />
          </div>
        </div>
      </div>
    );
  }

  // SECTION 15: Nutrition
  if (currentSection === 15) {
    return (
      <div>
        <h3 className={headingClass}>15. Nutrition</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col gap-2">
            <span className={labelClass}>
              Infant &amp; Young Child Feeding Support Needed?{' '}
              <span className="text-rose-500">*</span>
            </span>
            {renderRadioOptions(
              'nut_iycf',
              data.iycfSupportNeeded,
              [
                { value: 'yes', label: 'Yes' },
                { value: 'no', label: 'No' },
              ],
              (val) => onChange('iycfSupportNeeded', val)
            )}
            {renderFieldError(errors.iycfSupportNeeded)}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rdana-nut-remarks" className={labelClass}>
              Remarks
            </label>
            <input
              id="rdana-nut-remarks"
              type="text"
              disabled={readOnly}
              value={data.nutritionRemarks}
              onChange={(e) => onChange('nutritionRemarks', e.target.value)}
              placeholder="Micronutrient supplements, etc."
              className={inputClass}
            />
          </div>
        </div>
      </div>
    );
  }

  // SECTION 16: Protection
  if (currentSection === 16) {
    return (
      <div>
        <h3 className={headingClass}>16. Protection</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col gap-2">
            <span className={labelClass}>Vulnerable Groups Identified</span>
            {renderCheckboxOptions('vulnerableGroups', VULNERABLE_GROUP_OPTIONS)}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rdana-prot-concerns" className={labelClass}>
              Protection Concerns
            </label>
            <input
              id="rdana-prot-concerns"
              type="text"
              disabled={readOnly}
              value={data.protectionConcerns}
              onChange={(e) => onChange('protectionConcerns', e.target.value)}
              placeholder="Lighting, child-friendly spaces"
              className={inputClass}
            />
          </div>
        </div>
      </div>
    );
  }

  // SECTION 17: Education
  if (currentSection === 17) {
    return (
      <div>
        <h3 className={headingClass}>17. Education</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rdana-schools-ec" className={labelClass}>
              Schools Used as Evacuation Centers
            </label>
            <RdanaNumberInput
              id="rdana-schools-ec"
              disabled={readOnly}
              value={data.schoolsAsEvacuationCenters}
              onChange={(val) => onChange('schoolsAsEvacuationCenters', val)}
              className={inputClass}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rdana-schools-dmg" className={labelClass}>
              Schools Damaged
            </label>
            <RdanaNumberInput
              id="rdana-schools-dmg"
              disabled={readOnly}
              value={data.schoolsDamaged}
              onChange={(val) => onChange('schoolsDamaged', val)}
              className={inputClass}
            />
          </div>
        </div>
      </div>
    );
  }

  // SECTION 18: Livelihood / Early Recovery
  if (currentSection === 18) {
    return (
      <div>
        <h3 className={headingClass}>18. Livelihood / Early Recovery</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col gap-2">
            <span className={labelClass}>Primary Livelihood Affected</span>
            {renderCheckboxOptions('livelihoodsAffected', LIVELIHOOD_OPTIONS)}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rdana-livelihood-needs" className={labelClass}>
              Early Recovery Needs
            </label>
            <input
              id="rdana-livelihood-needs"
              type="text"
              disabled={readOnly}
              value={data.earlyRecoveryNeeds}
              onChange={(e) => onChange('earlyRecoveryNeeds', e.target.value)}
              placeholder="Cash-for-work, tools, seeds"
              className={inputClass}
            />
          </div>
        </div>
      </div>
    );
  }

  // SECTION 19: Community Engagement
  if (currentSection === 19) {
    return (
      <div>
        <h3 className={headingClass}>19. Community Engagement</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="flex flex-col gap-2">
            <span className={labelClass}>
              Community Feedback Mechanism Active?{' '}
              <span className="text-rose-500">*</span>
            </span>
            {renderRadioOptions(
              'comm_eng',
              data.communityFeedbackActive,
              [
                { value: 'yes', label: 'Yes' },
                { value: 'no', label: 'No' },
              ],
              (val) => onChange('communityFeedbackActive', val)
            )}
            {renderFieldError(errors.communityFeedbackActive)}
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="rdana-comm-concerns" className={labelClass}>
              Key Community Concerns
            </label>
            <input
              id="rdana-comm-concerns"
              type="text"
              disabled={readOnly}
              value={data.communityConcerns}
              onChange={(e) => onChange('communityConcerns', e.target.value)}
              placeholder="Information needs, rumors, requests"
              className={inputClass}
            />
          </div>
        </div>
      </div>
    );
  }

  // SECTION 20: Over-all Assessment
  if (currentSection === 20) {
    return (
      <div>
        <h3 className={headingClass}>
          20. Over-all Assessment (Enumerator Observation Only)
        </h3>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="rdana-overall" className={labelClass}>
            Overall Severity &amp; Immediate Recommendations{' '}
            <span className="text-rose-500">*</span>
          </label>
          <textarea
            id="rdana-overall"
            rows={5}
            disabled={readOnly}
            value={data.overallAssessment}
            onChange={(e) => onChange('overallAssessment', e.target.value)}
            placeholder="Summarize critical observations, urgent life-saving priorities, and recommended next steps for EOC..."
            className={textareaClass}
          />
          {renderFieldError(errors.overallAssessment)}
        </div>
      </div>
    );
  }

  // SECTION 21: Sign-Off (Submitted By)
  return (
    <div>
      <h3 className={headingClass}>21. Sign-Off (Submitted By)</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="rdana-sign-name" className={labelClass}>
            Name <span className="text-rose-500">*</span>
          </label>
          <input
            id="rdana-sign-name"
            type="text"
            disabled={readOnly}
            value={data.signOffName}
            onChange={(e) => onChange('signOffName', e.target.value)}
            placeholder="Full Name"
            className={inputClass}
          />
          {renderFieldError(errors.signOffName)}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="rdana-sign-designation" className={labelClass}>
            Designation <span className="text-rose-500">*</span>
          </label>
          <input
            id="rdana-sign-designation"
            type="text"
            disabled={readOnly}
            value={data.signOffDesignation}
            onChange={(e) => onChange('signOffDesignation', e.target.value)}
            placeholder="e.g., RDANA Team Leader"
            className={inputClass}
          />
          {renderFieldError(errors.signOffDesignation)}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="rdana-sign-org" className={labelClass}>
            Organization <span className="text-rose-500">*</span>
          </label>
          <input
            id="rdana-sign-org"
            type="text"
            disabled={readOnly}
            value={data.signOffOrganization}
            onChange={(e) => onChange('signOffOrganization', e.target.value)}
            placeholder="e.g., Cebu PDRRMO"
            className={inputClass}
          />
          {renderFieldError(errors.signOffOrganization)}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="rdana-sign-contact" className={labelClass}>
            Contact # <span className="text-rose-500">*</span>
          </label>
          <input
            id="rdana-sign-contact"
            type="tel"
            disabled={readOnly}
            value={data.signOffContact}
            onChange={(e) => onChange('signOffContact', e.target.value)}
            placeholder="+63 9XX XXX XXXX"
            className={inputClass}
          />
          {renderFieldError(errors.signOffContact)}
        </div>

        <div className="flex flex-col gap-1.5 md:col-span-2">
          <label htmlFor="rdana-sign-email" className={labelClass}>
            Email <span className="text-rose-500">*</span>
          </label>
          <input
            id="rdana-sign-email"
            type="email"
            disabled={readOnly}
            value={data.signOffEmail}
            onChange={(e) => onChange('signOffEmail', e.target.value)}
            placeholder="officer@pdrrmo.cebu.gov.ph"
            className={inputClass}
          />
          {renderFieldError(errors.signOffEmail)}
        </div>
      </div>
    </div>
  );
}

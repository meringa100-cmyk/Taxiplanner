/* Taxi Planner — voorspellende signalen V1
 * Pure analysefunctie: leest ritgegevens, verandert niets en schrijft niets op.
 * Geschikt om later gecontroleerd in de Planner-cockpit te integreren.
 */
(function (root) {
  'use strict';

  const ACTIVE = new Set(['waiting', 'picked']);
  const DEFAULT_MAX_STOPS = 8;
  const DEFAULT_TRAVEL_MINUTES = 20;
  const DEFAULT_SCHOOL_DEADLINE = 8 * 60 + 30;

  function minutes(value, fallback) {
    if (value == null || value === '') return fallback;
    const n = Number(value);
    return Number.isFinite(n) && n >= 0 && n < 1440 ? n : fallback;
  }

  function analyzeTaxiPlan(input) {
    const options = input || {};
    const kids = Array.isArray(options.kids) ? options.kids : [];
    const maxStops = Math.max(1, Number(options.maxStops) || DEFAULT_MAX_STOPS);
    const nowMinutes = options.nowMinutes != null && options.nowMinutes !== '' &&
      Number.isFinite(Number(options.nowMinutes))
      ? Number(options.nowMinutes) : null;
    const alerts = [];
    const activeKids = kids.filter(k => k && ACTIVE.has(k.status));
    const byDriver = new Map();

    function add(level, code, kid, message, detail) {
      alerts.push({
        level,
        code,
        kidId: kid && kid.id != null ? String(kid.id) : null,
        kidName: kid && kid.name ? String(kid.name) : null,
        driver: kid && kid.driver ? String(kid.driver) : null,
        message,
        detail: detail || ''
      });
    }

    // 1. Ritrisico's: ontbrekende toewijzing, vertraging en schooldeadline.
    activeKids.forEach(kid => {
      const driver = String(kid.driver || '').trim();
      if (!driver) {
        add('high', 'UNASSIGNED', kid,
          'Actieve rit heeft nog geen chauffeur.',
          'Wijs een beschikbare chauffeur en voertuig toe.');
      } else {
        if (!byDriver.has(driver)) byDriver.set(driver, []);
        byDriver.get(driver).push(kid);
      }

      const delay = Math.max(0, Number(kid.delay) || 0);
      if (delay >= 10) {
        add(delay >= 20 ? 'high' : 'medium', 'DELAY', kid,
          'Er staat vertraging op deze rit.',
          delay + ' minuten geregistreerd.');
      }

      const pickup = Number(kid.timeMin);
      if (Number.isFinite(pickup) && pickup >= 0 && pickup < 1440) {
        const deadline = minutes(kid.arrivalDeadlineMin, DEFAULT_SCHOOL_DEADLINE);
        const travelRaw = kid.schoolTravelMinutes != null
          ? kid.schoolTravelMinutes : kid.pickupToSchoolMinutes;
        const travelKnown = Number.isFinite(Number(travelRaw)) && Number(travelRaw) >= 0;
        const travel = travelKnown ? Number(travelRaw) : DEFAULT_TRAVEL_MINUTES;
        const estimatedArrival = pickup + delay + travel;
        if (estimatedArrival > deadline) {
          add('high', 'SCHOOL_DEADLINE', kid,
            'Geschatte aankomst op school is na de uiterlijke aankomsttijd.',
            'Geschat ' + formatTime(estimatedArrival) + ', uiterlijk ' +
              formatTime(deadline) + (travelKnown ? '.' : ' (voorlopige reistijdschatting).'));
        } else if (deadline - estimatedArrival <= 10) {
          add('medium', 'TIGHT_SCHOOL_WINDOW', kid,
            'Weinig speling tot de uiterlijke aankomsttijd op school.',
            Math.max(0, deadline - estimatedArrival) +
              ' minuten marge' + (travelKnown ? '.' : ' (voorlopige reistijdschatting).'));
        }
      }

      if (nowMinutes != null && Number.isFinite(pickup) &&
          pickup + delay < nowMinutes && kid.status === 'waiting') {
        add('high', 'PICKUP_OVERDUE', kid,
          'Ophaaltijd is verstreken, maar de rit staat nog op wachtend.',
          'Controleer de actuele ritstatus.');
      }
    });

    // 2. Capaciteits- en dubbele-ophaaltijdsignalen per chauffeur.
    byDriver.forEach((rides, driver) => {
      if (rides.length > maxStops) {
        add('high', 'CAPACITY', null,
          driver + ' heeft meer actieve kinderen dan de ingestelde buscapaciteit.',
          rides.length + ' actieve kinderen; maximum ' + maxStops + '.');
      }

      const seen = new Map();
      rides.forEach(kid => {
        const t = Number(kid.timeMin);
        if (!Number.isFinite(t)) return;
        const key = String(t);
        if (seen.has(key)) {
          add('high', 'DUPLICATE_PICKUP_TIME', kid,
            'Twee ritten bij dezelfde chauffeur hebben exact dezelfde ophaaltijd.',
            'Controleer de planning met ' + String(seen.get(key).name || seen.get(key).id || 'een andere rit') + '.');
        } else {
          seen.set(key, kid);
        }
      });
    });

    const rank = { high: 0, medium: 1, low: 2 };
    alerts.sort((a, b) => rank[a.level] - rank[b.level] ||
      a.code.localeCompare(b.code));

    return {
      version: '1.0.0',
      mode: 'rule-based-preview',
      readOnly: true,
      summary: {
        activeRides: activeKids.length,
        driversInUse: byDriver.size,
        high: alerts.filter(a => a.level === 'high').length,
        medium: alerts.filter(a => a.level === 'medium').length,
        totalAlerts: alerts.length
      },
      alerts
    };
  }

  function formatTime(value) {
    const m = Math.max(0, Math.round(value));
    return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' +
      String(m % 60).padStart(2, '0');
  }

  root.TaxiPlannerPredictiveAI = Object.freeze({ analyzeTaxiPlan });
})(typeof window !== 'undefined' ? window : globalThis);

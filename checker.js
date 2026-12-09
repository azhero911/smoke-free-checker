/* Smoke Free Checker — shared checker logic.
   Rule (Tobacco and Vapes Act 2026, from 1 January 2027): it is an offence
   to sell tobacco products, herbal smoking products or cigarette papers to
   anyone born on or after 1 January 2009. Born before that date: the
   tobacco age of sale is 18, as before.
   Vapes and nicotine products are a separate rule: 18+ for everyone.
   All logic runs in the browser. No data leaves the device. */

(function () {
  'use strict';

  var CUTOFF_YEAR = 2009;
  var CUTOFF_MONTH = 0; // January
  var CUTOFF_DAY = 1;

  // Parse a yyyy-mm-dd value into a local Date, or null if invalid.
  function parseDOB(value) {
    if (!value || typeof value !== 'string') return null;
    var parts = value.split('-');
    if (parts.length !== 3) return null;
    var y = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10);
    var d = parseInt(parts[2], 10);
    if (isNaN(y) || isNaN(m) || isNaN(d)) return null;
    if (m < 1 || m > 12 || d < 1 || d > 31) return null;
    var date = new Date(y, m - 1, d);
    // Reject impossible dates such as 31 February (Date rolls them over).
    if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
    return date;
  }

  // Full years of age on a given date.
  function calcAge(dob, today) {
    var age = today.getFullYear() - dob.getFullYear();
    var monthDiff = today.getMonth() - dob.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) age--;
    return age;
  }

  // Core verdict. today defaults to now so tests can pass a fixed date.
  // Returns: { status: 'allowed' | 'never' | 'error', code, age }
  function getVerdict(value, today) {
    today = today || new Date();
    var dob = parseDOB(value);
    if (!dob) return { status: 'error', code: 'invalid' };
    var todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (dob.getTime() > todayMidnight.getTime()) return { status: 'error', code: 'future' };
    var cutoff = new Date(CUTOFF_YEAR, CUTOFF_MONTH, CUTOFF_DAY);
    if (dob.getTime() < cutoff.getTime()) {
      return { status: 'allowed', code: 'allowed', age: calcAge(dob, today) };
    }
    return { status: 'never', code: 'never', age: calcAge(dob, today) };
  }

  function renderVerdict(box, result, mode) {
    box.classList.remove('verdict-yes', 'verdict-no', 'verdict-error');
    var html = '';
    if (result.status === 'error') {
      box.classList.add('verdict-error');
      if (result.code === 'future') {
        html = '<h3>That date is in the future</h3><p>Please enter a date of birth that has already happened.</p>';
      } else {
        html = '<h3>Enter your date of birth</h3><p>Please pick a valid date of birth using the date field above.</p>';
      }
      box.innerHTML = html;
    } else if (result.status === 'allowed') {
      box.classList.add('verdict-yes');
      if (mode === 'retailer') {
        html = '<h3 class="big">SELL</h3>' +
          '<p>This customer was born before 1 January 2009, so the tobacco age of sale is 18, as before.</p>' +
          '<p>Still check ID if they look under 25 or you are unsure. The sale is only lawful if the customer is 18 or over.</p>';
      } else {
        html = '<h3 class="big">Yes &mdash; you can buy tobacco from age 18</h3>' +
          '<p>You were born before 1 January 2009, so the new born-2009 rule does not apply to you. Your age today is <strong>' + result.age + '</strong>.</p>' +
          '<p>The old rule still applies: you must be 18 or over, and the shop can ask for ID.</p>';
      }
      box.innerHTML = html;
    } else {
      box.classList.add('verdict-no');
      if (mode === 'retailer') {
        html = '<h3 class="big">DO NOT SELL</h3>' +
          '<p>This customer was born on or after 1 January 2009. From 1 January 2027 it is an offence to sell them tobacco products, herbal smoking products or cigarette papers &mdash; even after they turn 18.</p>' +
          '<p>Refuse the sale. Selling to someone born on or after 1 January 2009 can lead to a &pound;200 fixed penalty notice in England, Wales and Scotland (&pound;250 in Northern Ireland).</p>';
      } else {
        html = '<h3 class="big">No &mdash; never, under the Tobacco and Vapes Act 2026</h3>' +
          '<p>You were born on or after 1 January 2009. From 1 January 2027, shops in the UK cannot legally sell you tobacco products, herbal smoking products or cigarette papers &mdash; not at 18, not at 19, not ever. The ban is based on your date of birth, and it never lifts.</p>' +
          '<p>Your age today is <strong>' + result.age + '</strong>, but age does not change the answer: the rule follows the date you were born.</p>';
      }
      box.innerHTML = html;
    }
    box.classList.add('show');
  }

  function initChecker(form) {
    var mode = form.getAttribute('data-mode') || 'consumer';
    var input = form.querySelector('input[type="date"]');
    var box = form.querySelector('.verdict');
    if (!input || !box) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      renderVerdict(box, getVerdict(input.value), mode);
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  function initContactForm(form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var note = form.querySelector('.form-note');
      if (note) note.classList.add('show');
    });
  }

  function initPrintButton(button) {
    button.addEventListener('click', function () {
      window.print();
    });
  }

  // Browser wiring — only runs when a document exists (not in Node tests).
  if (typeof document !== 'undefined') {
    document.addEventListener('DOMContentLoaded', function () {
      var forms = document.querySelectorAll('form[data-mode]');
      for (var i = 0; i < forms.length; i++) initChecker(forms[i]);
      var contact = document.querySelector('.contact-form');
      if (contact) initContactForm(contact);
      var printBtn = document.querySelector('[data-print]');
      if (printBtn) initPrintButton(printBtn);
    });
  }

  // Node test export.
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { getVerdict: getVerdict, calcAge: calcAge, parseDOB: parseDOB };
  }
})();

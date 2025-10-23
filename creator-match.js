// creator-match.js
// Drives the placement quiz modal: stepper, validation, matching, and results.
// Expects window.CD_CREATORS from content-creators.js (safe if missing).

document.addEventListener('DOMContentLoaded', function () {
    const quizModal = document.getElementById('placement-quiz-modal');
    if (!quizModal) return;
  
    // --- Elements ---
    const steps        = Array.from(quizModal.querySelectorAll('.quiz-step-placement-quiz'));
    const total        = steps.length;
    const nextBtn      = quizModal.querySelector('.quiz-next-placement-quiz');
    const backBtn      = quizModal.querySelector('.quiz-back-placement-quiz');
    const submitBtn    = quizModal.querySelector('.quiz-submit-placement-quiz');
    const progressBar  = quizModal.querySelector('.quiz-progress-bar-placement-quiz');
    const stepIndexEl  = quizModal.querySelector('.quiz-step-index-placement-quiz');
    const stepTotalEl  = quizModal.querySelector('.quiz-step-total-placement-quiz');
    const payloadInput = quizModal.querySelector('#pq-payload');
    const formEl       = quizModal.querySelector('.quiz-form-placement-quiz');
  
    const loaderEl     = quizModal.querySelector('.quiz-loading-placement-quiz');
    const resultsEl    = quizModal.querySelector('.quiz-results-placement-quiz');
    const resultsList  = quizModal.querySelector('.quiz-results-list');
    const resultsCount = quizModal.querySelector('.quiz-results-count strong');
    const editBtn      = quizModal.querySelector('.quiz-edit-answers');
    const closeBtn     = quizModal.querySelector('.close-modal-placement-quiz');
  
    // Set total steps label dynamically
    if (stepTotalEl) stepTotalEl.textContent = total;
  
    // --- State ---
    var current = 0;
    var data = {
      business: "", platforms: [], goal: "", budget: "", notes: "",
      niches: [], size: "any", region: "",
      name: "", email: "", phone: ""
    };
  
    // --- Helpers ---
    function showStep(i){
      steps.forEach(function(s, idx){ s.classList.toggle('is-active', idx === i); });
      current = i;
      if (stepIndexEl) stepIndexEl.textContent = (current + 1);
      if (progressBar && total > 1) {
        progressBar.style.width = Math.round((current / (total - 1)) * 100) + '%';
      }
      backBtn.disabled = (current === 0);
      nextBtn.style.display   = (current === total - 1) ? 'none' : 'inline-block';
      submitBtn.style.display = (current === total - 1) ? 'inline-block' : 'none';
    }
  
    function validateStep(i){
      var step = steps[i];
      if (!step) return true;
  
      // custom validators
      if (step.dataset.validate === 'checkbox-any') {
        var any = step.querySelectorAll('input[type="checkbox"]:checked').length > 0;
        if (!any){ alert('Please choose at least one option.'); return false; }
        return true;
      }
      if (step.dataset.validate === 'radio-one') {
        var anyR = step.querySelectorAll('input[type="radio"]:checked').length > 0;
        if (!anyR){ alert('Please choose one option.'); return false; }
        return true;
      }
  
      // built-in required checks
      var fields = step.querySelectorAll('input, select, textarea');
      for (var k=0;k<fields.length;k++){
        var f = fields[k];
        if (!f.checkValidity()){ f.reportValidity(); return false; }
      }
      return true;
    }
  
    function collectData(){
      data.business  = (quizModal.querySelector('#pq-business')?.value || '').trim();
  
      var platforms = quizModal.querySelectorAll('input[name="platforms"]:checked');
      data.platforms = Array.prototype.slice.call(platforms).map(function(i){ return i.value; });
  
      data.goal      = quizModal.querySelector('#pq-goal')?.value || "";
      data.budget    = quizModal.querySelector('#pq-budget')?.value || "";
      data.notes     = (quizModal.querySelector('#pq-notes')?.value || '').trim();
  
      var niches = quizModal.querySelectorAll('input[name="niches"]:checked');
      data.niches = Array.prototype.slice.call(niches).map(function(i){ return i.value; });
  
      var sizePick = quizModal.querySelector('input[name="size"]:checked');
      data.size    = sizePick ? sizePick.value : 'any';
  
      data.region  = quizModal.querySelector('#pq-region')?.value || "";
  
      data.name    = (quizModal.querySelector('#pq-name')?.value || '').trim();
      data.email   = (quizModal.querySelector('#pq-email')?.value || '').trim();
      data.phone   = (quizModal.querySelector('#pq-phone')?.value || '').trim();
  
      if (payloadInput) payloadInput.value = JSON.stringify(data);
    }
  
    function resetForm(){
      steps.forEach(function(s){ s.classList.remove('is-active'); });
      formEl.reset();
      resultsEl.style.display = 'none';
      loaderEl.style.display  = 'none';
      formEl.style.display    = 'block';
      data = {
        business:"", platforms:[], goal:"", budget:"", notes:"",
        niches:[], size:"any", region:"",
        name:"", email:"", phone:""
      };
      showStep(0);
      collectData();
    }
  
    // --- Matching helpers (DEFENSIVE) ---
    function includesAny(arr, targets){
      if (!Array.isArray(arr) || !Array.isArray(targets)) return false;
      for (var i = 0; i < targets.length; i++){
        if (arr.indexOf(targets[i]) !== -1) return true;
      }
      return false;
    }
  
    function budgetToBand(budget){
      switch(budget){
        case '£20–£50':  return {min:20, max:50};
        case '£50–£100': return {min:50, max:100};
        case '£100–£250':return {min:100, max:250};
        case '£250+':    return {min:250, max:10000};
        default:         return {min:0,   max:10000};
      }
    }
  
    function priceBandToAvg(priceBand){
      if (typeof priceBand !== 'string') return 0;
      var parts = priceBand.replace(/[£\s]/g,'').split('–');
      if (parts.length === 2){
        var a = parseInt(parts[0],10);
        var b = parts[1].indexOf('+')>-1 ? a : parseInt(parts[1],10);
        if (isNaN(a)) a = 0; if (isNaN(b)) b = a;
        return (a + b) / 2;
      }
      return 0;
    }
  
    function scoreCreator(creator, a){
      var score = 0;
  
      // Safety: normalize arrays/fields
      var creatorPlatforms = Array.isArray(creator.platforms) ? creator.platforms : [];
      var creatorNiches    = Array.isArray(creator.niches) ? creator.niches
                            : (Array.isArray(creator.genres) ? creator.genres : []);
      var creatorSize      = creator.size || '';
      var creatorRegion    = creator.region || '';
      var creatorViews     = Number(creator.typical_views || 0);
      var creatorER        = Number(creator.engagement_rate || 0);
      var creatorPriceBand = creator.price_band || '';
      var excluded         = Array.isArray(creator.excluded_businesses) ? creator.excluded_businesses : [];
  
      // Hard reject if business matches excluded list (simple contains)
      var biz = (a.business || '').toLowerCase();
      for (var i=0;i<excluded.length;i++){
        if (biz.indexOf(String(excluded[i]).toLowerCase()) !== -1) return 0;
      }
  
      // Platform fit (strong)
      if (a.platforms.length && includesAny(creatorPlatforms, a.platforms)) score += 35;
  
      // Niche fit
      if (a.niches.length && includesAny(creatorNiches, a.niches)) score += 25;
  
      // Size preference
      if (a.size === 'any' || creatorSize === a.size) score += 12;
  
      // Goal weighting
      if (a.goal === 'Awareness' || a.goal === 'Traffic'){
        if (creatorViews >= 30000) score += 16;
        else if (creatorViews >= 15000) score += 10;
        else score += 6;
      } else if (a.goal) { // Leads/Sales
        if (creatorER >= 5.0) score += 16;
        else if (creatorER >= 4.0) score += 10;
        else score += 6;
      }
  
      // Budget alignment
      var chosen = budgetToBand(a.budget);
      var creatorAvg = priceBandToAvg(creatorPriceBand);
      if (creatorAvg >= chosen.min && creatorAvg <= chosen.max) score += 12;
      else if (Math.abs(creatorAvg - ((chosen.min+chosen.max)/2)) <= 25) score += 6;
  
      // Region (soft)
      if (!a.region || a.region === creatorRegion) score += 5;
  
      return score; // ~0-100
    }
  
    function computeMatches(a){
      var pool = Array.isArray(window.CD_CREATORS) ? window.CD_CREATORS : [];
      var scored = pool.map(function(c){
        return { creator:c, score: scoreCreator(c, a) };
      }).sort(function(x,y){ return y.score - x.score; });
  
      // Keep score >= 45, but guarantee at least top 2 if available
      var filtered = [];
      for (var i=0;i<scored.length;i++){
        if (scored[i].score >= 45) filtered.push(scored[i]);
      }
      if (filtered.length < 2) filtered = scored.slice(0, Math.max(2, scored.length));
      return filtered;
    }
  
    function formatViews(n){
      n = Number(n||0);
      if (n >= 1000) return Math.round(n/1000) + 'k';
      return ''+n;
    }
  
    function renderResults(matches){
      resultsList.innerHTML = '';
      if (resultsCount) resultsCount.textContent = matches.length;
  
      for (var i=0;i<matches.length;i++){
        var c = matches[i].creator;
        var niches   = (c.niches && c.niches.length ? c.niches : (c.genres || []));
        var li = document.createElement('li');
        li.className = 'quiz-result-item';
        li.innerHTML =
          '<div class="quiz-result-row"><div class="quiz-result-label">Niches</div><div class="quiz-result-value">'+ niches.join(', ') +'</div></div>'+
          '<div class="quiz-result-row"><div class="quiz-result-label">Platforms</div><div class="quiz-result-value">'+ (Array.isArray(c.platforms)? c.platforms.join(', ') : '') +'</div></div>'+
          '<div class="quiz-result-row"><div class="quiz-result-label">Creator size</div><div class="quiz-result-value">'+ (c.size || '') +'</div></div>'+
          '<div class="quiz-result-row"><div class="quiz-result-label">Region</div><div class="quiz-result-value">'+ (c.region || '') +'</div></div>'+
          '<div class="quiz-result-row"><div class="quiz-result-label">Typical views</div><div class="quiz-result-value">'+ formatViews(c.typical_views) +'</div></div>'+
          '<div class="quiz-result-row"><div class="quiz-result-label">Engagement rate</div><div class="quiz-result-value">'+ (c.engagement_rate || 0) +'%</div></div>'+
          '<div class="quiz-result-row"><div class="quiz-result-label">Price band</div><div class="quiz-result-value">'+ (c.price_band || '') +'</div></div>';
        resultsList.appendChild(li);
      }
    }
  
    // --- Events ---
    nextBtn.addEventListener('click', function(){
      if (!validateStep(current)) return;
      collectData();
      showStep(Math.min(current + 1, total - 1));
    });
  
    backBtn.addEventListener('click', function(){
      showStep(Math.max(current - 1, 0));
    });
  
    // Enter -> Next (unless on last step)
    quizModal.addEventListener('keydown', function(e){
      if (e.key === 'Enter' && !e.shiftKey && nextBtn.style.display !== 'none') {
        e.preventDefault();
        nextBtn.click();
      }
    });
  
    // Submit -> loader -> match -> results
    formEl.addEventListener('submit', function(e){
      e.preventDefault();
      if (!validateStep(current)) return;
      collectData();
  
      // Show loader for 5s
      formEl.style.display   = 'none';
      loaderEl.style.display = 'flex';
      resultsEl.style.display= 'none';
  
      setTimeout(function(){
        try{
          var matches = computeMatches(data);
          renderResults(matches);
          loaderEl.style.display = 'none';
          resultsEl.style.display= 'block';
        }catch(err){
          console.error('Matching failed:', err);
          loaderEl.style.display = 'none';
          formEl.style.display   = 'block';
          alert('Something went wrong while matching creators. Please try again.');
        }
      }, 5000);
    });
  
    // Edit answers
    if (editBtn){
      editBtn.addEventListener('click', function(){
        resultsEl.style.display = 'none';
        formEl.style.display    = 'block';
        showStep(0);
      });
    }
  
    // Open/reset via trigger button: .open-modal[data-modal="placement-quiz-modal"]
    document.addEventListener('click', function(e){
      var opener = e.target.closest('.open-modal[data-modal="placement-quiz-modal"]');
      if (!opener) return;
      resetForm();
    });
  
    // Close button returns you to a clean state next time
    if (closeBtn){
      closeBtn.addEventListener('click', function(){
        // If you also hide the modal elsewhere, just ensure reset on next open:
        // Here we only reset the internal state.
        resetForm();
        // If using an external modal system that toggles aria-hidden, do that here.
        const root = document.getElementById('placement-quiz-modal');
        if (root) root.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('modal-open');
      });
    }
  
    // Init first step
    showStep(0);
    collectData();
  });
  
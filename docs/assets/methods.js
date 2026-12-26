const repo="https://github.com/manyucr7/rolex-market-atlas";
document.querySelector('#menu').onclick=e=>e.currentTarget.setAttribute('aria-expanded',document.querySelector('nav').classList.toggle('open'));
document.querySelector('#main').innerHTML=`
<section class="hero"><div class="wrap intro"><div class="cap">06 / How I did the research</div>
<h1>Is the same watch <i>actually cheaper?</i></h1>
<p>I love watches, so I picked a dataset of luxury watch listings to see how much asking prices vary from country to country. I started with Hong Kong and the US. For the exact same Rolex, where were sellers asking less?</p></div></section>
<div class="wrap prose plate article">
<h2>I started with five brands</h2>
<p>I looked at Rolex, Omega, Tudor, Audemars Piguet and Patek Philippe. Going through the listings, I realised how much information a model name leaves out. Two watches can both be called a Speedmaster and still be very different watches. Even a reference number can turn up under more than one brand.</p>
<p>I used Python to clean the data and kept the brand and reference together. I set aside rows with missing prices or references and flagged possible repeats. I ended up with 124,042 usable listings out of 147,285 across those five brands. That’s the historical archive behind the Studio.</p>
<h2>Then the answer flipped</h2>
<p>For the country comparison I focused on Rolex because I had a separate dataset that let me line up the same reference in different countries on the same date. I used DuckDB to do that matching.</p>
<p>On 13 December 2026, Hong Kong looked 6.75% more expensive. But I was comparing 49 references there with 145 in the US. So I went back and checked what happened if I only kept the 49 that both markets had.</p>
<div class="numberPair"><div>All available codes<b>+6.75%</b>49 in Hong Kong · 145 in the US</div><div>Matching codes<b>−7.84%</b>49 in each market</div></div>
<p>What I found interesting was that the Hong Kong figure stayed exactly the same at $15,110. The US median went from $14,155 to $16,395 just by changing which references I included. That’s what flipped the result.</p>
<p>I also compared each pair individually. Hong Kong came in lower on 45 of 49 codes. The median of those individual differences was −13.63%. That’s a different calculation from comparing the two market medians, so I kept both figures on the dashboard.</p>
<h2>Would I add 10% for an unworn watch?</h2>
<p>I went back to the older listings for this one. I compared Unworn and Very good examples of the same Rolex reference, keeping at least 20 listings on each side. Of the 91 references that qualified, 90 had a higher Unworn median. Only 52 cleared 10%.</p>
<p>I used a sign test to check how often the difference went above and below that threshold. At 10% the split was close enough that I wouldn’t apply a flat premium to every watch. For the GMT-Master II 126710BLRO, for example, the gap was just 4.53%.</p>
<h2>How I checked my work</h2>
<p>I split 10,146 historical listings into five groups. Each time I kept one group aside, estimated its asking prices using the other four and checked how far off I was. I tried a reference median, a median that also used condition and a regression that included production year.</p>
<p>The reference and condition median did best in that exercise. Its average miss was $2,956, compared with $3,021 for reference alone. That’s a small improvement. I’d still want to see the actual watch, its condition and what comes with it before reading too much into a number.</p>
<h2>What I can say from the data</h2>
<p>These are asking prices. I don’t know what someone finally paid. I also kept the dealer activity separate because a listing marked sold doesn’t tell me the final price. I used two country snapshots, and I wouldn’t call that a long-term trend.</p>
<p>I built the dashboards in Tableau and used the same four tables for the website. I kept things dynamic so I could see how asking prices change when I switch markets or pick a different watch reference. Anyone visiting Rolex Market Atlas can do the same.</p>
<section class="resources"><div class="overline">Research materials</div><h2>My sources and working files</h2>
<p><a href="https://www.kaggle.com/datasets/philmorekoung11/luxury-watch-listings">Philmore Koung · Luxury Watch Listings ↗</a><br>September 2023 archive. Listing dates are unknown and I assumed USD. I used this for cleaning, condition comparisons and historical price estimates.</p>
<p><a href="https://github.com/timepiecehunter/used-rolex-prices/tree/a0721b27f9f8c6a45bed5bbcda3a1460c5884eee">Timepiece Hunter · Country and dealer snapshots ↗</a><br>10 November and 13 December 2026. I matched references and calculated price differences for markets with at least ten matches on both dates. The two dealer samples overlap. Adapted under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>
<p><a href="https://www.aiplannermail.com/free-resale-price-api/">SoldSignal · Weekly archive ↗</a><br>I used nine weekly observations per watch for a separate exploratory exercise. Adapted under CC BY 4.0.</p>
<div class="flex"><a href="${repo}">GitHub ↗</a><a href="${repo}/tree/main/notebooks">Notebooks ↗</a><a href="${repo}/tree/main/sql">SQL ↗</a><a href="${repo}/blob/main/reports/04_findings.md">Statistical findings ↗</a><a href="${repo}/tree/main/dashboard/Data">Data tables ↗</a><a href="Rolex-Market-Atlas.twbx" download>Tableau workbook ↓</a><a href="assets/three-LICENSE.txt">Three.js licence</a></div></section></div>`;

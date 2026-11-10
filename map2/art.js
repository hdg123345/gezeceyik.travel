// Landmark illustrations + their world positions, lifted VERBATIM out of the
// old engine (index.html lines 11591-12370). These are drawn assets, not
// architecture -- the brief allows reusing illustrations, and redrawing 36
// landmarks by hand would change the site's look for no reason.
//
// The old engine mounted each one as live SVG DOM inside one <svg> and let CSS
// animate it forever (`lmBob`, running even when parked). Here they are
// rasterised ONCE into bitmaps at load and blitted by the 2D overlay, so the
// cost is a drawImage per visible landmark on frames the camera actually moves.
    export const ICONS = {
      // --- PHYSICAL GEOGRAPHY ------------------------------------------------
      // The other 36 symbols are things people built. These are the ground
      // itself, and they use one shared vocabulary so the map reads as a
      // relief map rather than as a set of icons: every form is drawn with a
      // LIT face and a SHADOW face from the same high-left sun, and the colour
      // climbs the same ramp everywhere it applies -- olive foothill, ochre
      // slope, brown shadow, grey rock, ivory snow. Nothing here is a flat
      // silhouette and nothing is a hue picked to be pretty: the ramp is what
      // says "this is high" or "this is dry" without a legend.
      alps:
        '<path d="M0 22 Q4 19.5 8 22 Z" fill="#6a7a52"/>' +
        '<path d="M14 22 Q18 19.5 22 22 Z" fill="#6a7a52"/>' +
        '<path d="M1 22 L7 8 L12 22 Z" fill="#a8864e"/>' +
        '<path d="M7 8 L12 22 L8.2 22 Z" fill="#7a5f36"/>' +
        '<path d="M10 22 L15 5 L21 22 Z" fill="#9c8a72"/>' +
        '<path d="M15 5 L21 22 L16.2 22 Z" fill="#6e6152"/>' +
        '<path d="M12.6 10 L15 5 L17.6 10 L15.8 9.2 L14 10.2 Z" fill="#eef2f4"/>' +
        '<path d="M5.3 11.4 L7 8 L8.9 11.4 L7.6 10.8 Z" fill="#eef2f4"/>',

      himalaya:
        '<path d="M0 22 Q5 19 10 22 Z" fill="#5e7046"/>' +
        '<path d="M0.5 22 L6 10 L11 22 Z" fill="#9c7f4a"/>' +
        '<path d="M6 10 L11 22 L7.2 22 Z" fill="#70542f"/>' +
        '<path d="M8 22 L15 3 L22 22 Z" fill="#8e8172"/>' +
        '<path d="M15 3 L22 22 L16.4 22 Z" fill="#625749"/>' +
        '<path d="M11.4 9.5 L15 3 L18.8 9.5 L16.6 8.4 L14.4 9.6 L12.8 8.8 Z" fill="#f2f6f8"/>' +
        '<path d="M4.2 13.6 L6 10 L8 13.6 L6.8 12.9 Z" fill="#f2f6f8"/>',

      andes:
        '<path d="M0 22 Q4 20 8 22 Z" fill="#6f7a4e"/>' +
        '<path d="M0.5 22 L5 11 L9.5 22 Z" fill="#96703f"/>' +
        '<path d="M5 11 L9.5 22 L6 22 Z" fill="#6a4a28"/>' +
        '<path d="M7 22 L14 4 L21.5 22 Z" fill="#8c7a65"/>' +
        '<path d="M14 4 L21.5 22 L15.4 22 Z" fill="#60513f"/>' +
        '<path d="M10.6 10.4 L14 4 L17.6 10.4 L15.6 9.4 L13.4 10.4 Z" fill="#f0f4f6"/>' +
        '<path d="M3.4 14.4 L5 11 L6.8 14.4 Z" fill="#f0f4f6"/>',

      rockies:
        '<path d="M0 22 L4 14 L8 22 Z" fill="#8a7152"/>' +
        '<path d="M4 14 L8 22 L5 22 Z" fill="#60503a"/>' +
        '<path d="M6 22 L12 6 L18 22 Z" fill="#9a8468"/>' +
        '<path d="M12 6 L18 22 L13.2 22 Z" fill="#6a5947"/>' +
        '<path d="M9.6 11 L12 6 L14.6 11 L13 10.2 L11.2 11 Z" fill="#edf1f3"/>' +
        '<path d="M15 22 L18.5 15 L22 22 Z" fill="#7d6a50"/>' +
        '<path d="M1.6 22 L2.9 18.4 L4.2 22 Z" fill="#3f5a3c"/>' +
        '<path d="M18.9 22 L20 19 L21.1 22 Z" fill="#3f5a3c"/>',

      // Dunes, not a hill: the lit crest runs across and the slip face falls
      // away into shadow, which is the shape a sand sea actually makes.
      sahara:
        '<rect x="0" y="21.2" width="22" height="1.8" fill="#b8883f"/>' +
        '<path d="M0 21.2 Q5 13 11 17 Q16 20 22 14 L22 21.2 Z" fill="#e8cf96"/>' +
        '<path d="M0 21.2 Q5 13 11 17 L11 21.2 Z" fill="#a87a39"/>' +
        '<path d="M3 21.2 L5 17.2 L7 21.2 Z" fill="#8c6128"/>' +
        '<path d="M0 21.2 Q6 18.4 11 20 Q17 21.8 22 19.2" fill="none" stroke="#ad8449" stroke-width="0.35"/>',

      arabian:
        '<rect x="0" y="21.2" width="22" height="1.8" fill="#bd9553"/>' +
        '<path d="M0 21.2 Q6 15 12 18 Q17 20.4 22 16.6 L22 21.2 Z" fill="#e6cf9e"/>' +
        '<path d="M0 21.2 Q6 15 12 18 L12 21.2 Z" fill="#ab8244"/>' +
        '<path d="M14 21.2 L15 12.6 L19 12.2 L20.4 21.2 Z" fill="#c08a55"/>' +
        '<path d="M19 12.2 L20.4 21.2 L17.4 21.2 Z" fill="#82522a"/>' +
        '<rect x="14.8" y="11.9" width="4.4" height="0.8" fill="#ad7846"/>',

      // Canopy, built from overlapping crowns at different depths rather than
      // one green mass -- the near crown is warmer and lighter than the far.
      amazon:
        '<rect x="0" y="21.4" width="22" height="1.6" fill="#3d5a3a"/>' +
        '<path d="M2 21.4 Q2 14 6.5 13 Q11 12 11 21.4 Z" fill="#2f5c33"/>' +
        '<path d="M11 21.4 Q11 11 15.5 10 Q20 11.4 20 21.4 Z" fill="#3b6e3c"/>' +
        '<path d="M15.5 10 Q20 11.4 20 21.4 L16.4 21.4 Z" fill="#27502c"/>' +
        '<ellipse cx="6" cy="15" rx="3.4" ry="2.4" fill="#4a7f45"/>' +
        '<ellipse cx="15" cy="12.6" rx="3.8" ry="2.6" fill="#558c4c"/>' +
        '<rect x="8" y="17" width="0.7" height="4.4" fill="#4a3826"/>' +
        '<rect x="17" y="16" width="0.7" height="5.4" fill="#4a3826"/>',

      congo:
        '<rect x="0" y="21.4" width="22" height="1.6" fill="#455633"/>' +
        '<path d="M1.5 21.4 Q1.5 13.6 6 12.6 Q10.5 13.6 10.5 21.4 Z" fill="#37602f"/>' +
        '<path d="M10.5 21.4 Q10.5 12.4 15 11.4 Q19.5 12.4 19.5 21.4 Z" fill="#456e34"/>' +
        '<path d="M15 11.4 Q19.5 12.4 19.5 21.4 L16 21.4 Z" fill="#2d4f27"/>' +
        '<ellipse cx="5.6" cy="14.6" rx="3.2" ry="2.3" fill="#56803f"/>' +
        '<ellipse cx="14.8" cy="13.8" rx="3.5" ry="2.4" fill="#628d47"/>' +
        '<rect x="7.6" y="16.6" width="0.7" height="4.8" fill="#4e3b26"/>',

      taiga:
        '<rect x="0" y="21.4" width="22" height="1.6" fill="#e6eaec"/>' +
        '<path d="M0 21.4 L3 16 L6 21.4 Z" fill="#2f4a3f"/>' +
        '<path d="M5 21.4 L9 11.6 L13 21.4 Z" fill="#35543f"/>' +
        '<path d="M9 11.6 L13 21.4 L9.8 21.4 Z" fill="#243b2f"/>' +
        '<path d="M12 21.4 L15.5 15 L19 21.4 Z" fill="#2f4a3f"/>' +
        '<path d="M17 21.4 L20 17.5 L22 21.4 Z" fill="#78837d"/>' +
        '<path d="M8.1 14 L9 11.6 L9.9 14 L9 13.4 Z" fill="#f0f4f6"/>' +
        '<path d="M19.2 19.1 L20 17.5 L20.9 19.1 Z" fill="#f0f4f6"/>',

      outback:
        '<rect x="0" y="21.2" width="22" height="1.8" fill="#b4714a"/>' +
        '<path d="M0 21.2 Q3 19.4 6 21.2 Z" fill="#9c5c38"/>' +
        '<path d="M3 21.2 L5 11.6 L15 11 L17.6 21.2 Z" fill="#c8824a"/>' +
        '<path d="M15 11 L17.6 21.2 L12.4 21.2 Z" fill="#8f5430"/>' +
        '<rect x="4.8" y="10.6" width="10.4" height="0.9" fill="#a8613a"/>' +
        '<path d="M18.4 21.2 L19.2 19.2 L20 21.2 Z" fill="#7d7a46"/>',

      // Eiffel Tower — iron lattice
      eiffel:
        '<path d="M2 22 Q3 16 7 14 L11 1 L15 14 Q19 16 20 22 Z" fill="#4a4540"/>' +
        '<path d="M11 1 L7 14 L15 14 Z" fill="#5a534a"/>' +
        '<path d="M5 22 Q11 12 17 22" fill="none" stroke="#2a241c" stroke-width="0.6"/>' +
        '<rect x="3" y="14" width="16" height="0.9" fill="#2a241c"/>' +
        '<rect x="6" y="9" width="10" height="0.7" fill="#2a241c"/>' +
        '<rect x="9" y="5" width="4" height="0.5" fill="#2a241c"/>' +
        '<line x1="11" y1="1" x2="11" y2="-0.4" stroke="#2a241c" stroke-width="0.8" stroke-linecap="round"/>',

      // Statue of Liberty — patina copper + pedestal
      liberty:
        // A paler, warmer pedestal: stone under copper, and the value anchor
        // that lifts the whole figure off a green continent.
        '<rect x="5" y="20" width="12" height="3.5" fill="#cfc2a6"/>' +
        '<rect x="4" y="19" width="14" height="1.1" fill="#8a7762"/>' +
        '<rect x="6" y="17" width="10" height="2" fill="#bdb094"/>' +
        // Verdigris, not sage. The old #8aab9a was within a few points of the
        // olive the map paints North America with, so the one landmark the
        // brief names first measured the weakest separation of the whole set
        // (|dL| 5.1 against its own surroundings). Oxidised copper really is
        // cooler and lighter than a green field -- this is the right colour
        // AND the readable one, which is the only reason to change it.
        '<path d="M9 9 L8 17 L14 17 L13 9 Z" fill="#79c2ad"/>' +
        '<path d="M8.2 13 H13.8 M8 16 H14" stroke="#3f8572" stroke-width="0.4"/>' +
        '<circle cx="11" cy="7.3" r="1.5" fill="#79c2ad"/>' +
        '<path d="M9 5.8 V4 M10 5.6 V3.5 M11 5.5 V3.2 M12 5.6 V3.5 M13 5.8 V4" stroke="#3f8572" stroke-width="0.7" stroke-linecap="round"/>' +
        '<path d="M13 9 L15 5.5 L15.4 3.4" fill="none" stroke="#79c2ad" stroke-width="1.5" stroke-linecap="round"/>' +
        '<path d="M15 3.4 Q14.6 1.8 15.5 1 Q15.6 2.2 16.3 1.7 Q15.8 2.8 16.4 3.6 Q15.5 3.2 15 4.2 Z" fill="#f0a050" stroke="#c8704a" stroke-width="0.4"/>' +
        '<rect x="6.5" y="11" width="2.2" height="3" fill="#3f8572" fill-opacity="0.7"/>',

      // Colosseum — warm stone arches
      colosseum:
        '<ellipse cx="11" cy="20.5" rx="9.5" ry="2.5" fill="#7a5a3a"/>' +
        '<path d="M2 20.5 V11 Q11 4.5 20 11 V20.5 Z" fill="#c4a07a"/>' +
        '<path d="M2 11 Q11 4.5 20 11" fill="none" stroke="#5a3e22" stroke-width="0.6"/>' +
        '<rect x="2.8" y="14" width="1.6" height="6" fill="#5a3e22"/>' +
        '<rect x="6" y="13" width="1.6" height="7" fill="#5a3e22"/>' +
        '<rect x="9.2" y="12.4" width="1.6" height="7.5" fill="#5a3e22"/>' +
        '<rect x="12.4" y="12.4" width="1.6" height="7.5" fill="#5a3e22"/>' +
        '<rect x="15.6" y="13" width="1.6" height="7" fill="#5a3e22"/>' +
        '<rect x="18.4" y="14" width="1.6" height="6" fill="#5a3e22"/>' +
        '<path d="M3.6 14.6 a0.8 0.8 0 0 1 1.6 0 M6.8 13.6 a0.8 0.8 0 0 1 1.6 0 M10 13 a0.8 0.8 0 0 1 1.6 0 M13.2 13 a0.8 0.8 0 0 1 1.6 0 M16.4 13.6 a0.8 0.8 0 0 1 1.6 0 M19.2 14.6 a0.8 0.8 0 0 1 1.6 0" stroke="#c4a07a" stroke-width="0.6" fill="#c4a07a"/>' +
        '<rect x="3.5" y="9" width="1.3" height="3" fill="#5a3e22"/>' +
        '<rect x="6.5" y="8" width="1.3" height="4" fill="#5a3e22"/>' +
        '<rect x="9.5" y="7.5" width="1.3" height="4.5" fill="#5a3e22"/>' +
        '<rect x="12.2" y="7.5" width="1.3" height="4.5" fill="#5a3e22"/>' +
        '<rect x="15.2" y="8" width="1.3" height="4" fill="#5a3e22"/>' +
        '<rect x="18.2" y="9" width="1.3" height="3" fill="#5a3e22"/>',

      // Pyramid + sphinx silhouette + sand
      pyramid:
        '<rect x="0" y="20" width="22" height="3" fill="#e8c890" fill-opacity="0.5"/>' +
        '<path d="M14 20 L19 11 L22 20 Z" fill="#a07840"/>' +
        '<path d="M2 20 L10 4 L18 20 Z" fill="#d4a974"/>' +
        '<path d="M10 4 L18 20 L10 20 Z" fill="#a07840"/>' +
        '<path d="M2 20 L10 4 L10 20 Z" fill="#e8c890"/>' +
        '<path d="M10 4 L10 20" stroke="#fff" stroke-width="0.4" stroke-opacity="0.35"/>' +
        '<path d="M3 20 Q4 18 5.5 18 Q6 17 7 17.5 L7.5 18 L7.5 20 Z" fill="#8a6438"/>' +
        '<line x1="0" y1="20" x2="22" y2="20" stroke="#8a6438" stroke-width="0.4"/>',

      // Taj Mahal — minarets + dome + reflecting pool
      taj:
        '<rect x="2" y="21.5" width="18" height="2" fill="#a8c8cc" fill-opacity="0.45"/>' +
        '<rect x="2" y="17.5" width="18" height="4" fill="#e8dac0"/>' +
        '<rect x="2" y="16.8" width="18" height="0.9" fill="#a89878"/>' +
        '<rect x="2.6" y="9" width="1.4" height="8" fill="#e8dac0" stroke="#a89878" stroke-width="0.3"/>' +
        '<rect x="5.4" y="9" width="1.4" height="8" fill="#e8dac0" stroke="#a89878" stroke-width="0.3"/>' +
        '<rect x="15.2" y="9" width="1.4" height="8" fill="#e8dac0" stroke="#a89878" stroke-width="0.3"/>' +
        '<rect x="18" y="9" width="1.4" height="8" fill="#e8dac0" stroke="#a89878" stroke-width="0.3"/>' +
        '<circle cx="3.3" cy="8.5" r="0.95" fill="#e8dac0" stroke="#a89878" stroke-width="0.3"/>' +
        '<circle cx="6.1" cy="8.5" r="0.95" fill="#e8dac0" stroke="#a89878" stroke-width="0.3"/>' +
        '<circle cx="15.9" cy="8.5" r="0.95" fill="#e8dac0" stroke="#a89878" stroke-width="0.3"/>' +
        '<circle cx="18.7" cy="8.5" r="0.95" fill="#e8dac0" stroke="#a89878" stroke-width="0.3"/>' +
        '<rect x="7.5" y="11.5" width="7" height="5.5" fill="#e8dac0" stroke="#a89878" stroke-width="0.3"/>' +
        '<path d="M7 11.5 Q7 5.5 11 4 Q15 5.5 15 11.5 Z" fill="#e8dac0" stroke="#a89878" stroke-width="0.5"/>' +
        '<path d="M6 13.5 Q6 11 7.5 10.3 Q9 11 9 13.5 Z" fill="#e8dac0" stroke="#a89878" stroke-width="0.3"/>' +
        '<path d="M13 13.5 Q13 11 14.5 10.3 Q16 11 16 13.5 Z" fill="#e8dac0" stroke="#a89878" stroke-width="0.3"/>' +
        '<line x1="11" y1="4" x2="11" y2="1.8" stroke="#a89878" stroke-width="0.7"/>' +
        '<circle cx="11" cy="1.6" r="0.4" fill="#a89878"/>',

      // Mt. Fuji — snow cap + foreground hints
      fuji:
        '<path d="M0 22 Q3 19 6 22 Z" fill="#5a7280"/>' +
        '<path d="M16 22 Q19 19 22 22 Z" fill="#5a7280"/>' +
        '<path d="M1 22 L9 6 L11 9 L21 22 Z" fill="#6a8090"/>' +
        '<path d="M11 9 L9 6 L9.4 22 L21 22 Z" fill="#3a5060" fill-opacity="0.35"/>' +
        '<path d="M5 12 L9 6 L11 9 L13 12 L10.5 13.6 L8.7 12.6 L6.6 13.6 Z" fill="#f8fafc" stroke="#3a5060" stroke-width="0.4"/>' +
        '<path d="M7 11 L7.5 10 L8 11 L8.6 10.4 L9.2 10.7" fill="none" stroke="#3a5060" stroke-width="0.3"/>' +
        '<circle cx="3" cy="20" r="0.4" fill="#f0a8b8"/>' +
        '<circle cx="4" cy="20.5" r="0.32" fill="#f0a8b8"/>' +
        '<circle cx="18" cy="20.3" r="0.4" fill="#f0a8b8"/>' +
        '<circle cx="19.2" cy="20.7" r="0.32" fill="#f0a8b8"/>',

      // Christ the Redeemer — figure with arms outstretched
      christ:
        '<path d="M5 23 L7 18 L15 18 L17 23 Z" fill="#5a4030" fill-opacity="0.55"/>' +
        '<rect x="8" y="15" width="6" height="3" fill="#8a8478"/>' +
        '<rect x="7.2" y="14.5" width="7.6" height="0.8" fill="#5a503e"/>' +
        '<path d="M10 8 L9 15 L13 15 L12 8 Z" fill="#c8c2b8"/>' +
        '<rect x="3.5" y="8.5" width="15" height="1" fill="#c8c2b8"/>' +
        '<rect x="3" y="8.3" width="0.9" height="1.6" rx="0.3" fill="#c8c2b8"/>' +
        '<rect x="18.1" y="8.3" width="0.9" height="1.6" rx="0.3" fill="#c8c2b8"/>' +
        '<circle cx="11" cy="6" r="1.5" fill="#c8c2b8"/>' +
        '<path d="M10 10 L9.7 15 M12 10 L12.3 15" stroke="#8a8478" stroke-width="0.4"/>',

      // Big Ben — Westminster clock tower
      bigben:
        '<rect x="8" y="22" width="6" height="2" fill="#7a5a3e"/>' +
        '<rect x="7.5" y="20" width="7" height="2" fill="#a08454"/>' +
        '<rect x="8.5" y="8" width="5" height="12" fill="#c4a07a"/>' +
        '<rect x="8.5" y="11" width="5" height="0.6" fill="#7a5a3e"/>' +
        '<rect x="8.5" y="14" width="5" height="0.6" fill="#7a5a3e"/>' +
        '<rect x="8.5" y="17" width="5" height="0.6" fill="#7a5a3e"/>' +
        '<circle cx="11" cy="6.5" r="2.3" fill="#e8dac0" stroke="#5a3e22" stroke-width="0.6"/>' +
        '<circle cx="11" cy="6.5" r="0.25" fill="#2a1a10"/>' +
        '<line x1="11" y1="6.5" x2="11" y2="5" stroke="#2a1a10" stroke-width="0.5" stroke-linecap="round"/>' +
        '<line x1="11" y1="6.5" x2="12.4" y2="6.5" stroke="#2a1a10" stroke-width="0.45" stroke-linecap="round"/>' +
        '<rect x="9.3" y="3.5" width="3.4" height="0.6" fill="#7a5a3e"/>' +
        '<path d="M9.3 3.5 L11 0.6 L12.7 3.5 Z" fill="#a08454" stroke="#5a3e22" stroke-width="0.4"/>' +
        '<line x1="11" y1="0.6" x2="11" y2="-0.6" stroke="#5a3e22" stroke-width="0.5"/>',

      // Saint Basil's Cathedral — Moscow onion domes
      basil:
        '<rect x="2.5" y="20" width="17" height="3.5" fill="#d4b89a"/>' +
        '<rect x="2.5" y="19.5" width="17" height="0.7" fill="#8a6438"/>' +
        '<rect x="4" y="12" width="2.5" height="8" fill="#e8dac0"/>' +
        '<rect x="15.5" y="12" width="2.5" height="8" fill="#e8dac0"/>' +
        '<path d="M3.5 12 Q3.5 8.5 5.25 7.4 Q7 8.5 7 12 Z" fill="#c84020"/>' +
        '<path d="M15 12 Q15 8.5 16.75 7.4 Q18.5 8.5 18.5 12 Z" fill="#4a7a9a"/>' +
        '<path d="M3.8 10 Q5.25 9.4 6.7 10 M15.3 10 Q16.75 9.4 18.2 10" stroke="#fff" stroke-width="0.35" fill="none" stroke-opacity="0.55"/>' +
        '<line x1="5.25" y1="7.4" x2="5.25" y2="6.2" stroke="#8a6438" stroke-width="0.5"/>' +
        '<line x1="16.75" y1="7.4" x2="16.75" y2="6.2" stroke="#8a6438" stroke-width="0.5"/>' +
        '<rect x="7.7" y="14" width="2" height="6" fill="#e8dac0"/>' +
        '<rect x="12.3" y="14" width="2" height="6" fill="#e8dac0"/>' +
        '<path d="M7.2 14 Q7.2 11 8.7 10 Q10.2 11 10.2 14 Z" fill="#e8a050"/>' +
        '<path d="M11.8 14 Q11.8 11 13.3 10 Q14.8 11 14.8 14 Z" fill="#6a5aab"/>' +
        '<path d="M7.5 12.4 Q8.7 11.9 9.9 12.4 M12.1 12.4 Q13.3 11.9 14.5 12.4" stroke="#fff" stroke-width="0.3" fill="none" stroke-opacity="0.55"/>' +
        '<line x1="8.7" y1="10" x2="8.7" y2="8.8" stroke="#8a6438" stroke-width="0.45"/>' +
        '<line x1="13.3" y1="10" x2="13.3" y2="8.8" stroke="#8a6438" stroke-width="0.45"/>' +
        '<rect x="10" y="12" width="2" height="8" fill="#e8dac0"/>' +
        '<path d="M9.4 12 Q9.4 5.5 11 3.5 Q12.6 5.5 12.6 12 Z" fill="#c84020"/>' +
        '<path d="M9.8 8 Q11 7.4 12.2 8" stroke="#fff" stroke-width="0.35" fill="none" stroke-opacity="0.6"/>' +
        '<line x1="11" y1="3.5" x2="11" y2="1" stroke="#8a6438" stroke-width="0.6"/>' +
        '<path d="M10.5 1.5 L11 0.4 L11.5 1.5 Z" fill="#e8c890"/>',

      // Sydney Opera House — white sails
      opera:
        '<rect x="0" y="20.5" width="22" height="3" fill="#5a8aab" fill-opacity="0.45"/>' +
        '<rect x="1" y="19" width="20" height="2" fill="#a89c88"/>' +
        '<rect x="1" y="18.5" width="20" height="0.7" fill="#7a685a"/>' +
        '<path d="M2 19 Q3 8 7 6 L8.5 19 Z" fill="#f4eedf" stroke="#a89878" stroke-width="0.35"/>' +
        '<path d="M5.5 19 Q7 5 11 3.5 L12.5 19 Z" fill="#e8e2d2" stroke="#a89878" stroke-width="0.35"/>' +
        '<path d="M9 19 Q11 5 15 3.5 L16.5 19 Z" fill="#f4eedf" stroke="#a89878" stroke-width="0.35"/>' +
        '<path d="M13 19 Q15 6 19 6 L20 19 Z" fill="#e8e2d2" stroke="#a89878" stroke-width="0.35"/>' +
        '<path d="M3 17 Q5 10 7 8 M6.5 17 Q9 8 11 6 M10 17 Q13 8 15 6 M14 17 Q16.5 9 19 8.5" stroke="#a89878" stroke-width="0.25" fill="none" stroke-opacity="0.55"/>',

      // Chinese Pagoda — multi-tiered temple
      pagoda:
        '<rect x="9" y="22" width="4" height="2" fill="#7a5a3e"/>' +
        '<rect x="7" y="20" width="8" height="2" fill="#a07a4a"/>' +
        '<path d="M5 20 L7 18 H15 L17 20 Q11 18.6 5 20 Z" fill="#c84020"/>' +
        '<path d="M5 20 Q11 19 17 20" fill="none" stroke="#8a3010" stroke-width="0.5"/>' +
        '<rect x="8" y="15.2" width="6" height="3" fill="#e8c890" stroke="#7a5a3e" stroke-width="0.3"/>' +
        '<rect x="8.7" y="15.8" width="1.5" height="2.2" fill="#5a3a20"/>' +
        '<rect x="11.8" y="15.8" width="1.5" height="2.2" fill="#5a3a20"/>' +
        '<path d="M6 15.2 L8 13.5 H14 L16 15.2 Q11 13.9 6 15.2 Z" fill="#c84020"/>' +
        '<path d="M6 15.2 Q11 14.4 16 15.2" fill="none" stroke="#8a3010" stroke-width="0.4"/>' +
        '<rect x="9" y="10.7" width="4" height="2.5" fill="#e8c890" stroke="#7a5a3e" stroke-width="0.3"/>' +
        '<rect x="10.4" y="11.3" width="1.2" height="1.6" fill="#5a3a20"/>' +
        '<path d="M7 10.7 L9 9 H13 L15 10.7 Q11 9.5 7 10.7 Z" fill="#c84020"/>' +
        '<path d="M7 10.7 Q11 9.9 15 10.7" fill="none" stroke="#8a3010" stroke-width="0.4"/>' +
        '<rect x="9.8" y="7" width="2.4" height="1.8" fill="#e8c890" stroke="#7a5a3e" stroke-width="0.3"/>' +
        '<path d="M8 7 L9.5 5.5 H12.5 L14 7 Q11 6.1 8 7 Z" fill="#c84020"/>' +
        '<line x1="11" y1="5.5" x2="11" y2="2" stroke="#a07a4a" stroke-width="0.7"/>' +
        '<circle cx="11" cy="2.2" r="0.55" fill="#e8c890" stroke="#7a5a3e" stroke-width="0.3"/>',

      // Machu Picchu — Andes ruins
      machu:
        '<path d="M0 23 L4 14 L9 9 L13 14 L18 8 L22 23 Z" fill="#7a8a78"/>' +
        '<path d="M9 9 L13 14 L9 23 L4 14 Z" fill="#5a6a58" fill-opacity="0.55"/>' +
        '<path d="M13 14 L18 8 L22 23 L13 23 Z" fill="#9aaa98"/>' +
        '<rect x="5" y="20" width="12" height="1.6" fill="#a89878"/>' +
        '<rect x="6" y="18.4" width="10" height="1.5" fill="#bca888"/>' +
        '<rect x="7.5" y="16.9" width="7" height="1.5" fill="#a89878"/>' +
        '<rect x="9" y="15.4" width="4" height="1.5" fill="#bca888"/>' +
        '<rect x="6.5" y="16.2" width="0.9" height="2.3" fill="#5a4a3a"/>' +
        '<rect x="10.3" y="14.7" width="0.9" height="2.2" fill="#5a4a3a"/>' +
        '<rect x="13.8" y="16.2" width="0.9" height="2.3" fill="#5a4a3a"/>' +
        '<rect x="8" y="19.6" width="0.7" height="1.4" fill="#5a4a3a"/>' +
        '<rect x="13.4" y="19.6" width="0.7" height="1.4" fill="#5a4a3a"/>' +
        '<line x1="0" y1="23" x2="22" y2="23" stroke="#3a4a38" stroke-width="0.3"/>',

      // Chichen Itza — Mayan stepped pyramid
      chichen:
        '<rect x="0" y="22" width="22" height="2" fill="#c8a878" fill-opacity="0.45"/>' +
        '<polygon points="2,22 20,22 18.5,19 3.5,19" fill="#a07a4a"/>' +
        '<polygon points="4,19 18,19 16.5,16 5.5,16" fill="#bc926a"/>' +
        '<polygon points="6,16 16,16 14.5,13 7.5,13" fill="#a07a4a"/>' +
        '<polygon points="8,13 14,13 12.7,10.5 9.3,10.5" fill="#bc926a"/>' +
        '<rect x="9.3" y="6.8" width="3.4" height="3.7" fill="#8a6438"/>' +
        '<rect x="10.4" y="7.8" width="1.2" height="2.7" fill="#3a2010"/>' +
        '<rect x="10.5" y="10.5" width="1" height="11.5" fill="#5a3e22"/>' +
        '<line x1="10.5" y1="13" x2="11.5" y2="13" stroke="#3a2010" stroke-width="0.3"/>' +
        '<line x1="10.5" y1="16" x2="11.5" y2="16" stroke="#3a2010" stroke-width="0.3"/>' +
        '<line x1="10.5" y1="19" x2="11.5" y2="19" stroke="#3a2010" stroke-width="0.3"/>' +
        '<rect x="9.3" y="6.5" width="3.4" height="0.4" fill="#5a3e22"/>',

      // Golden Gate Bridge — red suspension
      goldengate:
        '<rect x="0" y="20" width="22" height="4" fill="#5a8aab" fill-opacity="0.45"/>' +
        '<path d="M0 20 L0 17 L3 15 L3 20 Z" fill="#a8a878" fill-opacity="0.6"/>' +
        '<path d="M19 20 L19 15 L22 17 L22 20 Z" fill="#a8a878" fill-opacity="0.6"/>' +
        '<line x1="0" y1="18" x2="22" y2="18" stroke="#c84020" stroke-width="1.3"/>' +
        '<rect x="4" y="4" width="1.8" height="14" fill="#c84020"/>' +
        '<rect x="16.2" y="4" width="1.8" height="14" fill="#c84020"/>' +
        '<path d="M4 6 L5.8 7 M5.8 6 L4 7 M4 10 L5.8 11 M5.8 10 L4 11 M4 14 L5.8 15 M5.8 14 L4 15" stroke="#8a3010" stroke-width="0.35"/>' +
        '<path d="M16.2 6 L18 7 M18 6 L16.2 7 M16.2 10 L18 11 M18 10 L16.2 11 M16.2 14 L18 15 M18 14 L16.2 15" stroke="#8a3010" stroke-width="0.35"/>' +
        '<path d="M4 6 Q11 14 18 6" fill="none" stroke="#c84020" stroke-width="0.9"/>' +
        '<line x1="6" y1="11" x2="6" y2="18" stroke="#c84020" stroke-width="0.35"/>' +
        '<line x1="8" y1="12.5" x2="8" y2="18" stroke="#c84020" stroke-width="0.35"/>' +
        '<line x1="10" y1="13.4" x2="10" y2="18" stroke="#c84020" stroke-width="0.35"/>' +
        '<line x1="12" y1="13.4" x2="12" y2="18" stroke="#c84020" stroke-width="0.35"/>' +
        '<line x1="14" y1="12.5" x2="14" y2="18" stroke="#c84020" stroke-width="0.35"/>' +
        '<line x1="16" y1="11" x2="16" y2="18" stroke="#c84020" stroke-width="0.35"/>',

      // Burj Khalifa — stepped supertall + Dubai skyline
      burj:
        '<rect x="0" y="22" width="22" height="2" fill="#d4a974" fill-opacity="0.4"/>' +
        '<rect x="3" y="18" width="2" height="4" fill="#a89878"/>' +
        '<rect x="5" y="16" width="2" height="6" fill="#c8b89a"/>' +
        '<rect x="15" y="17" width="2" height="5" fill="#a89878"/>' +
        '<rect x="17" y="19" width="2" height="3" fill="#c8b89a"/>' +
        '<rect x="9.4" y="13" width="3.2" height="9" fill="#a8c0d0"/>' +
        '<rect x="9.7" y="9" width="2.6" height="4" fill="#b8d0e0"/>' +
        '<rect x="10" y="5.5" width="2" height="3.5" fill="#c8d8e8"/>' +
        '<rect x="10.4" y="3" width="1.2" height="2.5" fill="#d8e4f0"/>' +
        '<line x1="11" y1="3" x2="11" y2="0.5" stroke="#5a6a7a" stroke-width="0.6"/>' +
        '<line x1="9.4" y1="15" x2="12.6" y2="15" stroke="#5a8aab" stroke-width="0.22" stroke-opacity="0.6"/>' +
        '<line x1="9.4" y1="17" x2="12.6" y2="17" stroke="#5a8aab" stroke-width="0.22" stroke-opacity="0.6"/>' +
        '<line x1="9.4" y1="19" x2="12.6" y2="19" stroke="#5a8aab" stroke-width="0.22" stroke-opacity="0.6"/>' +
        '<line x1="9.4" y1="21" x2="12.6" y2="21" stroke="#5a8aab" stroke-width="0.22" stroke-opacity="0.6"/>' +
        '<line x1="11" y1="13" x2="11" y2="22" stroke="#5a8aab" stroke-width="0.22" stroke-opacity="0.5"/>',

      // Hassan II Mosque — Moroccan minaret
      hassan:
        '<rect x="2" y="20" width="18" height="3" fill="#d4b88a"/>' +
        '<rect x="2" y="19.6" width="18" height="0.5" fill="#8a6438"/>' +
        '<path d="M3 19.6 Q3.5 17 5 16.5 Q6.5 17 7 19.6 Z" fill="#e8dac0" stroke="#8a6438" stroke-width="0.3"/>' +
        '<path d="M15 19.6 Q15.5 17 17 16.5 Q18.5 17 19 19.6 Z" fill="#e8dac0" stroke="#8a6438" stroke-width="0.3"/>' +
        '<line x1="5" y1="16.5" x2="5" y2="15.2" stroke="#8a6438" stroke-width="0.45"/>' +
        '<line x1="17" y1="16.5" x2="17" y2="15.2" stroke="#8a6438" stroke-width="0.45"/>' +
        '<rect x="9.3" y="5" width="3.4" height="15" fill="#c8a070"/>' +
        '<rect x="9.3" y="8" width="3.4" height="0.45" fill="#8a6438"/>' +
        '<rect x="9.3" y="12" width="3.4" height="0.45" fill="#8a6438"/>' +
        '<rect x="9.3" y="16" width="3.4" height="0.45" fill="#8a6438"/>' +
        '<rect x="10.4" y="9.5" width="1.2" height="2" fill="#5a3a20"/>' +
        '<rect x="10.4" y="13.5" width="1.2" height="2" fill="#5a3a20"/>' +
        '<rect x="10.4" y="17.5" width="1.2" height="2" fill="#5a3a20"/>' +
        '<rect x="8.8" y="4.5" width="4.4" height="0.6" fill="#8a6438"/>' +
        '<rect x="9.6" y="2.2" width="2.8" height="2.5" fill="#c8a070"/>' +
        '<path d="M9.4 2.2 L11 0.2 L12.6 2.2 Z" fill="#8a6438"/>',

      // Table Mountain — flat-top + Cape Town hint
      table:
        '<rect x="0" y="20.5" width="22" height="2.5" fill="#5a8aab" fill-opacity="0.5"/>' +
        '<rect x="0" y="19.3" width="22" height="1.3" fill="#c8b89a"/>' +
        '<rect x="2" y="18.2" width="0.8" height="1.1" fill="#a89878"/>' +
        '<rect x="3.5" y="17.6" width="0.7" height="1.7" fill="#a89878"/>' +
        '<rect x="5" y="18.4" width="0.6" height="0.9" fill="#a89878"/>' +
        '<rect x="17" y="18.1" width="0.7" height="1.2" fill="#a89878"/>' +
        '<rect x="18.5" y="17.8" width="0.6" height="1.5" fill="#a89878"/>' +
        '<path d="M1 19.3 L3 12 L6 7 L18 7 L20 12 L21 19.3 Z" fill="#7a8478"/>' +
        '<rect x="6" y="6" width="12" height="1.2" fill="#5a6458"/>' +
        '<path d="M5 11 L5.5 17 M8 9 L8 18 M11 8 L11 18 M14 8 L14 18 M17 9 L17 17" stroke="#5a6458" stroke-width="0.35" stroke-opacity="0.65"/>' +
        '<line x1="18.5" y1="7.5" x2="20" y2="14" stroke="#3a3a3a" stroke-width="0.25"/>' +
        '<ellipse cx="6" cy="7.3" rx="2.5" ry="0.7" fill="#fff" fill-opacity="0.7"/>' +
        '<ellipse cx="11" cy="7" rx="3" ry="0.75" fill="#fff" fill-opacity="0.7"/>' +
        '<ellipse cx="16" cy="7.3" rx="2.5" ry="0.7" fill="#fff" fill-opacity="0.7"/>',

      // Great Mosque of Djenné — Mali (mud-brick architecture)
      djenne:
        '<rect x="0" y="20" width="22" height="3" fill="#c89858" fill-opacity="0.55"/>' +
        '<rect x="2" y="13" width="18" height="7" fill="#bc8a48"/>' +
        '<rect x="2" y="13" width="18" height="0.55" fill="#7a5028"/>' +
        '<rect x="4" y="7" width="2.5" height="6" fill="#bc8a48"/>' +
        '<rect x="9.75" y="5" width="2.5" height="8" fill="#bc8a48"/>' +
        '<rect x="15.5" y="7" width="2.5" height="6" fill="#bc8a48"/>' +
        '<path d="M4 7 L5.25 5 L6.5 7 Z" fill="#a87038"/>' +
        '<path d="M9.75 5 L11 2.5 L12.25 5 Z" fill="#a87038"/>' +
        '<path d="M15.5 7 L16.75 5 L18 7 Z" fill="#a87038"/>' +
        '<line x1="5.25" y1="5" x2="5.25" y2="3" stroke="#7a5028" stroke-width="0.4"/>' +
        '<line x1="11" y1="2.5" x2="11" y2="0.5" stroke="#7a5028" stroke-width="0.4"/>' +
        '<line x1="16.75" y1="5" x2="16.75" y2="3" stroke="#7a5028" stroke-width="0.4"/>' +
        '<circle cx="5.25" cy="3" r="0.3" fill="#7a5028"/>' +
        '<circle cx="11" cy="0.5" r="0.35" fill="#7a5028"/>' +
        '<circle cx="16.75" cy="3" r="0.3" fill="#7a5028"/>' +
        '<line x1="2" y1="15" x2="0.5" y2="15" stroke="#5a3818" stroke-width="0.45"/>' +
        '<line x1="2" y1="17" x2="0.5" y2="17" stroke="#5a3818" stroke-width="0.45"/>' +
        '<line x1="20" y1="15" x2="21.5" y2="15" stroke="#5a3818" stroke-width="0.45"/>' +
        '<line x1="20" y1="17" x2="21.5" y2="17" stroke="#5a3818" stroke-width="0.45"/>' +
        '<line x1="6.5" y1="11" x2="6.5" y2="9" stroke="#5a3818" stroke-width="0.4"/>' +
        '<line x1="9.75" y1="9" x2="9.75" y2="7" stroke="#5a3818" stroke-width="0.4"/>' +
        '<line x1="12.25" y1="9" x2="12.25" y2="7" stroke="#5a3818" stroke-width="0.4"/>' +
        '<line x1="15.5" y1="11" x2="15.5" y2="9" stroke="#5a3818" stroke-width="0.4"/>' +
        '<rect x="10.2" y="16" width="1.6" height="4" fill="#5a3818"/>' +
        '<rect x="5" y="16" width="0.8" height="1.2" fill="#5a3818"/>' +
        '<rect x="7" y="16" width="0.8" height="1.2" fill="#5a3818"/>' +
        '<rect x="14.2" y="16" width="0.8" height="1.2" fill="#5a3818"/>' +
        '<rect x="16.2" y="16" width="0.8" height="1.2" fill="#5a3818"/>',

      // West African Tribal Mask — Nigeria/Cameroon area
      mask:
        '<rect x="0" y="20" width="22" height="3" fill="#7a8a4a" fill-opacity="0.45"/>' +
        '<line x1="2" y1="20" x2="2" y2="12" stroke="#5a6438" stroke-width="0.4" stroke-opacity="0.5"/>' +
        '<line x1="3" y1="20" x2="3" y2="14" stroke="#5a6438" stroke-width="0.3" stroke-opacity="0.5"/>' +
        '<line x1="19" y1="20" x2="19" y2="12" stroke="#5a6438" stroke-width="0.4" stroke-opacity="0.5"/>' +
        '<line x1="20" y1="20" x2="20" y2="14" stroke="#5a6438" stroke-width="0.3" stroke-opacity="0.5"/>' +
        '<ellipse cx="11" cy="11" rx="4.5" ry="7.8" fill="#8a5028"/>' +
        '<ellipse cx="11" cy="11" rx="4.5" ry="7.8" fill="none" stroke="#3a2010" stroke-width="0.4"/>' +
        '<path d="M9 5 L9.5 2 L11 3.5 L12.5 2 L13 5 Z" fill="#3a2010"/>' +
        '<path d="M9 7 L13 7 M9.5 8 L12.5 8" stroke="#3a2010" stroke-width="0.4" fill="none"/>' +
        '<ellipse cx="9.5" cy="10" rx="0.9" ry="0.4" fill="#f0e8d8"/>' +
        '<ellipse cx="12.5" cy="10" rx="0.9" ry="0.4" fill="#f0e8d8"/>' +
        '<circle cx="9.5" cy="10" r="0.25" fill="#1a0a02"/>' +
        '<circle cx="12.5" cy="10" r="0.25" fill="#1a0a02"/>' +
        '<rect x="10.6" y="11" width="0.8" height="3.5" fill="#3a2010"/>' +
        '<line x1="7.5" y1="12" x2="9" y2="12.5" stroke="#3a2010" stroke-width="0.35"/>' +
        '<line x1="7.5" y1="13" x2="9" y2="13.5" stroke="#3a2010" stroke-width="0.35"/>' +
        '<line x1="13" y1="12.5" x2="14.5" y2="12" stroke="#3a2010" stroke-width="0.35"/>' +
        '<line x1="13" y1="13.5" x2="14.5" y2="13" stroke="#3a2010" stroke-width="0.35"/>' +
        '<rect x="9.5" y="15.5" width="3" height="1.2" fill="#3a2010"/>' +
        '<line x1="10.5" y1="15.5" x2="10.5" y2="16.7" stroke="#8a5028" stroke-width="0.3"/>' +
        '<line x1="11.5" y1="15.5" x2="11.5" y2="16.7" stroke="#8a5028" stroke-width="0.3"/>' +
        '<path d="M10 18 L11 17.5 L12 18 Z" fill="#3a2010"/>',

      // Maasai Warrior — East Africa
      maasai:
        '<rect x="0" y="20" width="22" height="3" fill="#c89858" fill-opacity="0.5"/>' +
        '<rect x="2" y="16" width="0.4" height="4" fill="#5a4030"/>' +
        '<ellipse cx="2.2" cy="15.5" rx="1.8" ry="0.7" fill="#7a8a4a" fill-opacity="0.55"/>' +
        '<circle cx="19" cy="6" r="1.8" fill="#f0a050" fill-opacity="0.5"/>' +
        '<line x1="6.5" y1="1" x2="6" y2="22" stroke="#5a4030" stroke-width="0.6" stroke-linecap="round"/>' +
        '<path d="M6.5 1 L6.15 -0.5 L6.85 -0.5 Z" fill="#7a8898"/>' +
        '<circle cx="11" cy="5" r="1.4" fill="#3a1a10"/>' +
        '<path d="M9.7 4.4 Q11 3 12.3 4.4 Z" fill="#1a0a02"/>' +
        '<circle cx="9.6" cy="5" r="0.25" fill="#d4a850"/>' +
        '<circle cx="12.4" cy="5" r="0.25" fill="#d4a850"/>' +
        '<ellipse cx="11" cy="7.5" rx="1.6" ry="0.5" fill="#f0e8d8" stroke="#a02030" stroke-width="0.35"/>' +
        '<path d="M8.5 8 L8 17 L14 17 L13.5 8 Z" fill="#a02030"/>' +
        '<line x1="8.3" y1="11" x2="13.7" y2="11" stroke="#1a0a02" stroke-width="0.3" stroke-opacity="0.4"/>' +
        '<line x1="8.2" y1="13.5" x2="13.8" y2="13.5" stroke="#1a0a02" stroke-width="0.3" stroke-opacity="0.4"/>' +
        '<line x1="10" y1="8" x2="10" y2="17" stroke="#1a0a02" stroke-width="0.25" stroke-opacity="0.3"/>' +
        '<line x1="12" y1="8" x2="12" y2="17" stroke="#1a0a02" stroke-width="0.25" stroke-opacity="0.3"/>' +
        '<rect x="9.5" y="17" width="1" height="3" fill="#3a1a10"/>' +
        '<rect x="11.5" y="17" width="1" height="3" fill="#3a1a10"/>' +
        '<line x1="7" y1="12" x2="8.5" y2="11" stroke="#3a1a10" stroke-width="0.85" stroke-linecap="round"/>' +
        '<rect x="5.9" y="11.7" width="1.2" height="0.6" fill="#3a1a10"/>',

      // Lalibela — Ethiopia rock-cut cross-shaped church
      lalibela:
        '<rect x="0" y="20" width="22" height="3" fill="#a07840" fill-opacity="0.6"/>' +
        '<rect x="0" y="14" width="22" height="6" fill="#7a5a3e"/>' +
        '<rect x="9" y="6" width="4" height="14" fill="#bca888" stroke="#5a3e22" stroke-width="0.45"/>' +
        '<rect x="3" y="11" width="16" height="4" fill="#bca888" stroke="#5a3e22" stroke-width="0.45"/>' +
        '<rect x="9.45" y="11.45" width="3.1" height="3.1" fill="#bca888"/>' +
        '<rect x="3" y="11" width="16" height="0.55" fill="#7a5a3e"/>' +
        '<rect x="9" y="6" width="4" height="0.55" fill="#7a5a3e"/>' +
        '<rect x="10.4" y="16" width="1.2" height="3" fill="#3a2010"/>' +
        '<rect x="4.5" y="12.5" width="1" height="1" fill="#3a2010"/>' +
        '<rect x="16.5" y="12.5" width="1" height="1" fill="#3a2010"/>' +
        '<rect x="10.6" y="2" width="0.8" height="4" fill="#7a5a3e"/>' +
        '<rect x="9.6" y="3" width="2.8" height="0.7" fill="#7a5a3e"/>',

      // Baobab Tree — Madagascar / African savanna
      baobab:
        '<rect x="0" y="20" width="22" height="3" fill="#c89858" fill-opacity="0.5"/>' +
        '<circle cx="18" cy="5" r="2.2" fill="#f0a050" fill-opacity="0.55"/>' +
        '<rect x="18.5" y="14" width="0.7" height="6" fill="#5a4030"/>' +
        '<ellipse cx="18.85" cy="13.5" rx="1.5" ry="0.55" fill="#5a6438" fill-opacity="0.7"/>' +
        '<rect x="1.8" y="15" width="0.5" height="5" fill="#5a4030"/>' +
        '<ellipse cx="2.05" cy="14.6" rx="1.2" ry="0.45" fill="#5a6438" fill-opacity="0.7"/>' +
        '<path d="M7 20 L8.2 14 L9 12 L9 8.5 L13 8.5 L13 12 L13.8 14 L15 20 Z" fill="#8a6850"/>' +
        '<path d="M9 12 L13 12" stroke="#5a4030" stroke-width="0.4"/>' +
        '<path d="M8.2 14 L13.8 14" stroke="#5a4030" stroke-width="0.35"/>' +
        '<ellipse cx="11" cy="7.8" rx="3.6" ry="1" fill="#5a6438"/>' +
        '<path d="M10 7.8 L8 5.7 M11 7.4 L11 5.2 M12 7.8 L14 5.7 M9 8 L7 6.3 M13 8 L15 6.3" stroke="#5a4030" stroke-width="0.45" stroke-linecap="round"/>' +
        '<circle cx="8" cy="5.6" r="0.65" fill="#7a8a4a"/>' +
        '<circle cx="11" cy="5.1" r="0.65" fill="#7a8a4a"/>' +
        '<circle cx="14" cy="5.6" r="0.65" fill="#7a8a4a"/>' +
        '<circle cx="7" cy="6.2" r="0.55" fill="#7a8a4a"/>' +
        '<circle cx="15" cy="6.2" r="0.55" fill="#7a8a4a"/>',

      // Canada — Maple leaf + pines + snow
      maple:
        '<rect x="0" y="20" width="22" height="3" fill="#f0f4f6" fill-opacity="0.6"/>' +
        '<ellipse cx="3" cy="20.5" rx="2.2" ry="0.6" fill="#fff"/>' +
        '<ellipse cx="18" cy="20.5" rx="2.2" ry="0.6" fill="#fff"/>' +
        '<path d="M2 19 L3 13 L4 19 Z" fill="#4a5e4a"/>' +
        '<path d="M2.3 17 L3 14 L3.7 17 Z" fill="#3a4e3a"/>' +
        '<rect x="2.85" y="19" width="0.3" height="1" fill="#5a3a20"/>' +
        '<path d="M18 19 L19 13 L20 19 Z" fill="#4a5e4a"/>' +
        '<path d="M18.3 17 L19 14 L19.7 17 Z" fill="#3a4e3a"/>' +
        '<rect x="18.85" y="19" width="0.3" height="1" fill="#5a3a20"/>' +
        '<path d="M11 2.5 L11.9 6 L13.6 5.3 L13 8.2 L15.3 8.2 L13 10.3 L13.9 13 L11.7 12 L11 15 L10.3 12 L8.1 13 L9 10.3 L6.7 8.2 L9 8.2 L8.4 5.3 L10.1 6 Z" fill="#c8202a" stroke="#8a0010" stroke-width="0.45"/>' +
        '<rect x="10.8" y="15" width="0.4" height="3" fill="#5a3a20"/>',

      // Argentina — Obelisco + tango dancers
      obelisk:
        '<rect x="0" y="20" width="22" height="3" fill="#a89878" fill-opacity="0.45"/>' +
        '<line x1="0" y1="21.5" x2="22" y2="21.5" stroke="#7a685a" stroke-width="0.2" stroke-opacity="0.4"/>' +
        '<path d="M9.7 20 L9.9 5 L10.6 3 L11.4 3 L11.1 5 L11.3 20 Z" fill="#e8dac0" stroke="#a89878" stroke-width="0.35"/>' +
        '<path d="M10.6 3 L11.4 3 L11.1 5 L11.3 20 L10.5 20 Z" fill="#a89878" fill-opacity="0.4"/>' +
        '<path d="M10.4 3 L11 1.3 L11.6 3 Z" fill="#a89878"/>' +
        '<rect x="3" y="17" width="0.5" height="3" fill="#2a1810"/>' +
        '<circle cx="3.25" cy="16.4" r="0.45" fill="#2a1810"/>' +
        '<path d="M3.5 17.4 L5 17.4" stroke="#2a1810" stroke-width="0.45" stroke-linecap="round"/>' +
        '<path d="M4.7 17 L4.3 20 L5.7 20 L5.5 17 Z" fill="#a02030"/>' +
        '<circle cx="5" cy="16.5" r="0.4" fill="#2a1810"/>' +
        '<path d="M5.5 19 L6.6 20" stroke="#a02030" stroke-width="0.55" stroke-linecap="round"/>' +
        '<rect x="17" y="17.5" width="0.4" height="2.5" fill="#2a1810"/>' +
        '<circle cx="17.2" cy="17" r="0.4" fill="#2a1810"/>' +
        '<path d="M17.4 18 L18.5 18" stroke="#2a1810" stroke-width="0.4"/>' +
        '<path d="M18.3 17.5 L18 20 L19 20 L18.8 17.5 Z" fill="#a02030"/>' +
        '<circle cx="18.6" cy="17.1" r="0.35" fill="#2a1810"/>',

      // Easter Island — Moai stone head
      moai:
        '<rect x="0" y="20" width="22" height="3" fill="#c89858" fill-opacity="0.45"/>' +
        '<rect x="0" y="22" width="22" height="1" fill="#5a8aab" fill-opacity="0.5"/>' +
        '<path d="M17 20 L17 16 Q17 14 17.5 14 L18.5 14 Q19 14 19 16 V20 Z" fill="#7a6a5a" fill-opacity="0.5"/>' +
        '<rect x="6" y="14" width="10" height="6" fill="#8a7565"/>' +
        '<path d="M7 14 L7 5 Q7.5 2 11 1.5 Q14.5 2 15 5 V14 Z" fill="#8a7565" stroke="#5a4a3a" stroke-width="0.4"/>' +
        '<rect x="7.5" y="6" width="7" height="1" fill="#5a4a3a" fill-opacity="0.55"/>' +
        '<rect x="8.3" y="7.5" width="1.7" height="1.4" fill="#3a2e22"/>' +
        '<rect x="12" y="7.5" width="1.7" height="1.4" fill="#3a2e22"/>' +
        '<path d="M10.4 8.8 L10.7 13 L11.3 13 L11.6 8.8 Z" fill="#5a4a3a"/>' +
        '<rect x="9.7" y="12.5" width="2.6" height="0.5" fill="#5a4a3a"/>' +
        '<path d="M7.5 12 L7 14 L8 14 Z" fill="#5a4a3a" fill-opacity="0.4"/>' +
        '<path d="M14.5 12 L15 14 L14 14 Z" fill="#5a4a3a" fill-opacity="0.4"/>' +
        '<rect x="7" y="9" width="0.4" height="3" fill="#5a4a3a" fill-opacity="0.6"/>' +
        '<rect x="14.6" y="9" width="0.4" height="3" fill="#5a4a3a" fill-opacity="0.6"/>',

      // Mecca — Kaaba cube + pilgrim ring
      mecca:
        '<rect x="0" y="20" width="22" height="3" fill="#d4c8b0" fill-opacity="0.55"/>' +
        '<ellipse cx="11" cy="17" rx="9" ry="2.6" fill="none" stroke="#a89878" stroke-width="0.3"/>' +
        '<circle cx="3" cy="17" r="0.5" fill="#fff" stroke="#7a685a" stroke-width="0.2"/>' +
        '<circle cx="5" cy="18.5" r="0.4" fill="#fff" stroke="#7a685a" stroke-width="0.2"/>' +
        '<circle cx="17" cy="18.5" r="0.4" fill="#fff" stroke="#7a685a" stroke-width="0.2"/>' +
        '<circle cx="19" cy="17" r="0.5" fill="#fff" stroke="#7a685a" stroke-width="0.2"/>' +
        '<circle cx="6" cy="15.5" r="0.4" fill="#fff"/>' +
        '<circle cx="16" cy="15.5" r="0.4" fill="#fff"/>' +
        '<rect x="7" y="9" width="8" height="9" fill="#1a1a1a"/>' +
        '<path d="M15 9 L16.5 8 L16.5 17 L15 18 Z" fill="#0a0a0a"/>' +
        '<path d="M7 9 L8.5 8 L16.5 8 L15 9 Z" fill="#2a2a2a"/>' +
        '<rect x="7" y="11" width="8" height="1" fill="#d4a850"/>' +
        '<path d="M15 11 L16.5 10 L16.5 11 L15 12 Z" fill="#b89040"/>' +
        '<rect x="10.5" y="13.5" width="1.6" height="4.3" fill="#d4a850" stroke="#8a6a20" stroke-width="0.2"/>',

      // Indonesia — Borobudur stepped temple with stupas
      borobudur:
        '<rect x="0" y="20" width="22" height="3" fill="#7a8a5a" fill-opacity="0.45"/>' +
        '<rect x="1" y="17.5" width="20" height="2.5" fill="#a89878"/>' +
        '<rect x="1" y="17" width="20" height="0.55" fill="#7a685a"/>' +
        '<rect x="3" y="14.5" width="16" height="2.5" fill="#bca888"/>' +
        '<rect x="3" y="14" width="16" height="0.55" fill="#7a685a"/>' +
        '<rect x="5" y="11.5" width="12" height="2.5" fill="#a89878"/>' +
        '<rect x="5" y="11" width="12" height="0.55" fill="#7a685a"/>' +
        '<rect x="7" y="9" width="8" height="2.5" fill="#bca888"/>' +
        '<rect x="7" y="8.5" width="8" height="0.55" fill="#7a685a"/>' +
        '<path d="M3.5 14 Q3.5 13 4 12.6 Q4.5 13 4.5 14 Z" fill="#bca888"/>' +
        '<line x1="4" y1="12.6" x2="4" y2="11.9" stroke="#7a685a" stroke-width="0.3"/>' +
        '<path d="M7.5 14 Q7.5 13 8 12.6 Q8.5 13 8.5 14 Z" fill="#bca888"/>' +
        '<line x1="8" y1="12.6" x2="8" y2="11.9" stroke="#7a685a" stroke-width="0.3"/>' +
        '<path d="M13.5 14 Q13.5 13 14 12.6 Q14.5 13 14.5 14 Z" fill="#bca888"/>' +
        '<line x1="14" y1="12.6" x2="14" y2="11.9" stroke="#7a685a" stroke-width="0.3"/>' +
        '<path d="M17.5 14 Q17.5 13 18 12.6 Q18.5 13 18.5 14 Z" fill="#bca888"/>' +
        '<line x1="18" y1="12.6" x2="18" y2="11.9" stroke="#7a685a" stroke-width="0.3"/>' +
        '<path d="M5.5 11 Q5.5 10 6 9.6 Q6.5 10 6.5 11 Z" fill="#a89878"/>' +
        '<path d="M15.5 11 Q15.5 10 16 9.6 Q16.5 10 16.5 11 Z" fill="#a89878"/>' +
        '<path d="M9 8.5 Q9 4 11 3 Q13 4 13 8.5 Z" fill="#bca888" stroke="#7a685a" stroke-width="0.4"/>' +
        '<line x1="11" y1="3" x2="11" y2="1.2" stroke="#7a685a" stroke-width="0.5"/>' +
        '<circle cx="11" cy="1.3" r="0.4" fill="#7a685a"/>',

      // Mongolia — Ger (yurt) + mountains + horse
      ger:
        '<rect x="0" y="20" width="22" height="3" fill="#a8a878" fill-opacity="0.55"/>' +
        '<path d="M0 17 L4 13 L8 14 L12 11 L18 14 L22 16 V20 H0 Z" fill="#6a7a8a" fill-opacity="0.55"/>' +
        '<path d="M0 14 L3 11.5 L4 13 L0 14 Z" fill="#f4f8fa" fill-opacity="0.7"/>' +
        '<path d="M3 14 L11 5 L19 14 Z" fill="#f4f0e8" stroke="#a89878" stroke-width="0.4"/>' +
        '<rect x="4" y="14" width="14" height="6" fill="#fff" stroke="#a89878" stroke-width="0.4"/>' +
        '<path d="M11 5 L6 14 M11 5 L8 14 M11 5 L10 14 M11 5 L12 14 M11 5 L14 14 M11 5 L16 14" stroke="#a89878" stroke-width="0.3"/>' +
        '<rect x="4" y="14" width="14" height="0.6" fill="#a04020"/>' +
        '<rect x="10" y="16" width="2.5" height="4" fill="#a04020" stroke="#5a2010" stroke-width="0.3"/>' +
        '<rect x="11.2" y="16" width="0.2" height="4" fill="#5a2010"/>' +
        '<circle cx="11" cy="5" r="0.85" fill="#f4f0e8" stroke="#a89878" stroke-width="0.35"/>' +
        '<path d="M11 4.5 Q11.5 3.5 11 2.5 Q10.5 1.5 11 0.5" fill="none" stroke="#a89878" stroke-width="0.35" stroke-opacity="0.6"/>',

      // Angkor Wat — Khmer temple with 5 towers
      angkor:
        '<rect x="0" y="21.5" width="22" height="2" fill="#5a8aab" fill-opacity="0.4"/>' +
        '<rect x="1" y="19.2" width="20" height="2.3" fill="#a07a4a"/>' +
        '<rect x="1" y="18.7" width="20" height="0.6" fill="#5a3e22"/>' +
        '<rect x="3" y="15" width="1.8" height="4" fill="#8a6438"/>' +
        '<rect x="6" y="14" width="1.8" height="5" fill="#8a6438"/>' +
        '<rect x="14.2" y="14" width="1.8" height="5" fill="#8a6438"/>' +
        '<rect x="17.2" y="15" width="1.8" height="4" fill="#8a6438"/>' +
        '<path d="M3 15 L3.9 11 L4.8 15 Z" fill="#a07a4a"/>' +
        '<path d="M6 14 L6.9 9.5 L7.8 14 Z" fill="#a07a4a"/>' +
        '<path d="M14.2 14 L15.1 9.5 L16 14 Z" fill="#a07a4a"/>' +
        '<path d="M17.2 15 L18.1 11 L19 15 Z" fill="#a07a4a"/>' +
        '<rect x="5" y="17" width="12" height="2.2" fill="#8a6438"/>' +
        '<rect x="9.4" y="12" width="3.2" height="7" fill="#8a6438"/>' +
        '<path d="M8.8 12 L11 4.5 L13.2 12 Z" fill="#a07a4a"/>' +
        '<line x1="11" y1="4.5" x2="11" y2="2.2" stroke="#5a3e22" stroke-width="0.6"/>' +
        '<circle cx="11" cy="2.3" r="0.4" fill="#5a3e22"/>',

      // Istanbul — Hagia Sophia / Blue Mosque silhouette, dome + minarets
      istanbul:
        '<rect x="0" y="20" width="22" height="3" fill="#c8b89a" fill-opacity="0.45"/>' +
        '<ellipse cx="11" cy="19" rx="9" ry="2.2" fill="#c8b488"/>' +
        '<path d="M6 19 Q6 11 11 9.5 Q16 11 16 19 Z" fill="#8aa8b8" stroke="#5a7888" stroke-width="0.3"/>' +
        '<path d="M7.3 15 Q11 12.5 14.7 15" stroke="#5a7888" stroke-width="0.35" fill="none"/>' +
        '<line x1="11" y1="9.5" x2="11" y2="7" stroke="#7a6848" stroke-width="0.5"/>' +
        '<circle cx="11" cy="6.6" r="0.4" fill="#c8a850"/>' +
        '<rect x="1.5" y="10" width="1.2" height="10" fill="#e8dcc0"/>' +
        '<path d="M1.2 10 L2.1 7.5 L3 10 Z" fill="#8aa8b8"/>' +
        '<rect x="19.3" y="10" width="1.2" height="10" fill="#e8dcc0"/>' +
        '<path d="M19 10 L19.9 7.5 L20.8 10 Z" fill="#8aa8b8"/>',

      // Helsinki Cathedral — white neoclassical, green dome
      helsinki:
        '<rect x="1" y="20" width="20" height="3" fill="#e8e4dc"/>' +
        '<rect x="1" y="19.5" width="20" height="0.7" fill="#b8b0a0"/>' +
        '<rect x="3.5" y="13" width="1.2" height="6.5" fill="#f4f0e8"/>' +
        '<rect x="17.3" y="13" width="1.2" height="6.5" fill="#f4f0e8"/>' +
        '<path d="M2.5 13 L19.5 13 L17 10.3 L5 10.3 Z" fill="#e8e4dc" stroke="#b8b0a0" stroke-width="0.3"/>' +
        '<path d="M7.5 10.3 Q7.5 6.5 9 6 Q10.5 6.5 10.5 10.3 Z" fill="#4a7a68"/>' +
        '<path d="M11.5 10.3 Q11.5 6.5 13 6 Q14.5 6.5 14.5 10.3 Z" fill="#4a7a68"/>' +
        '<rect x="9" y="9" width="4" height="2" fill="#f4f0e8"/>' +
        '<path d="M8.3 9 Q11 3.5 13.7 9 Z" fill="#4a7a68"/>' +
        '<line x1="11" y1="3.5" x2="11" y2="1.5" stroke="#7a6848" stroke-width="0.5"/>' +
        '<circle cx="11" cy="1.2" r="0.35" fill="#c8a850"/>',

      // Viking ship — Norway
      viking:
        '<rect x="0" y="18" width="22" height="6" fill="#3a6a8a"/>' +
        '<path d="M0 18 Q5 16.5 11 18 T22 18 V19.5 Q16 18.5 11 19.5 T0 19.5 Z" fill="#4a7a9a" fill-opacity="0.7"/>' +
        '<path d="M2 18 Q3 13 6 12.5 L17 12.5 Q19 13 19.5 18 Q11 19.5 2 18 Z" fill="#7a5a3e"/>' +
        '<path d="M17 12.5 Q19.5 11 20.5 7 Q19 8.5 17.5 8.5 Z" fill="#6a4a30"/>' +
        '<circle cx="19.6" cy="8.6" r="0.4" fill="#2a1810"/>' +
        '<line x1="9" y1="12.5" x2="9" y2="3" stroke="#5a3e22" stroke-width="0.6"/>' +
        '<path d="M6.5 4 L11.5 4 L11 6.5 L7 6.5 Z" fill="#e8dac0"/>' +
        '<path d="M6.5 4 L11.5 4 L11.2 5.2 L6.8 5.2 Z" fill="#b8402c"/>' +
        '<path d="M6 7 L12 7 L11.4 9.5 L6.6 9.5 Z" fill="#e8dac0"/>' +
        '<path d="M6 7 L12 7 L11.7 8.2 L6.3 8.2 Z" fill="#b8402c"/>' +
        '<circle cx="4" cy="15" r="0.35" fill="#e8dac0"/>' +
        '<circle cx="6.5" cy="15.3" r="0.35" fill="#e8dac0"/>' +
        '<circle cx="15" cy="15.3" r="0.35" fill="#e8dac0"/>',

      // Kiwi bird — New Zealand's national symbol
      kiwi:
        '<ellipse cx="11" cy="23.5" rx="9" ry="1" fill="#4a5e4a" fill-opacity="0.3"/>' +
        '<ellipse cx="10.5" cy="15" rx="7" ry="6" fill="#6a4a30"/>' +
        '<ellipse cx="8" cy="13" rx="5.5" ry="4.8" fill="#7a5a3e" fill-opacity="0.6"/>' +
        '<path d="M10 11 Q4 10.5 1 12" fill="none" stroke="#4a3018" stroke-width="1.6" stroke-linecap="round"/>' +
        '<circle cx="9.8" cy="10.3" r="0.55" fill="#2a1810"/>' +
        '<rect x="7.5" y="19" width="1.3" height="3" fill="#c8a850"/>' +
        '<rect x="12.5" y="19" width="1.3" height="3" fill="#c8a850"/>' +
        '<path d="M6.5 22 L9.5 22 L8.2 23.3 Z" fill="#c8a850"/>' +
        '<path d="M11.5 22 L14.5 22 L13.2 23.3 Z" fill="#c8a850"/>',

      // Coffee cup — Colombian coffee culture
      coffee:
        '<ellipse cx="11" cy="22.5" rx="8" ry="1.2" fill="#a89878" fill-opacity="0.4"/>' +
        '<path d="M5 13 H16 L15 20 Q15 22 12.5 22 H8.5 Q6 22 6 20 Z" fill="#e8dac0" stroke="#a89878" stroke-width="0.4"/>' +
        '<ellipse cx="10.5" cy="13" rx="5.5" ry="1.3" fill="#5a3a20"/>' +
        '<path d="M16 15 Q19.5 15 19.5 17.5 Q19.5 20 16 19.5" fill="none" stroke="#a89878" stroke-width="1.1"/>' +
        '<path d="M8 10 Q7 8 8.3 6.5 Q8.6 8.3 9.6 7.6" fill="none" stroke="#c8b89a" stroke-width="0.7" stroke-linecap="round"/>' +
        '<path d="M11 9.5 Q10 7.5 11.3 6 Q11.6 7.8 12.6 7.1" fill="none" stroke="#c8b89a" stroke-width="0.7" stroke-linecap="round"/>' +
        '<path d="M14 10 Q13 8 14.3 6.5 Q14.6 8.3 15.6 7.6" fill="none" stroke="#c8b89a" stroke-width="0.7" stroke-linecap="round"/>',

      // Elephant — Phuket, Thailand
      elephant:
        '<rect x="0" y="20" width="22" height="3" fill="#c89858" fill-opacity="0.5"/>' +
        '<circle cx="19" cy="4.5" r="1.6" fill="#f0a050" fill-opacity="0.45"/>' +
        '<rect x="2" y="16" width="0.4" height="4" fill="#5a4030"/>' +
        '<ellipse cx="2.2" cy="15.5" rx="1.8" ry="0.7" fill="#7a8a4a" fill-opacity="0.6"/>' +
        '<ellipse cx="12" cy="14" rx="6" ry="3.5" fill="#7a7268"/>' +
        '<rect x="7" y="14" width="1.7" height="5.5" fill="#7a7268"/>' +
        '<rect x="9" y="14" width="1.7" height="5.5" fill="#7a7268"/>' +
        '<rect x="14" y="14" width="1.7" height="5.5" fill="#7a7268"/>' +
        '<rect x="16" y="14" width="1.7" height="5.5" fill="#7a7268"/>' +
        '<rect x="7" y="19.2" width="1.7" height="0.4" fill="#4a4238"/>' +
        '<rect x="9" y="19.2" width="1.7" height="0.4" fill="#4a4238"/>' +
        '<rect x="14" y="19.2" width="1.7" height="0.4" fill="#4a4238"/>' +
        '<rect x="16" y="19.2" width="1.7" height="0.4" fill="#4a4238"/>' +
        '<ellipse cx="6.5" cy="11.5" rx="2.8" ry="2.5" fill="#7a7268"/>' +
        '<ellipse cx="8" cy="10.5" rx="2.2" ry="2.7" fill="#5a5248"/>' +
        '<ellipse cx="8" cy="10.5" rx="1.7" ry="2.2" fill="#7a7268"/>' +
        '<path d="M4 10.5 Q1.8 13.5 2.5 17.5" fill="none" stroke="#7a7268" stroke-width="1.8" stroke-linecap="round"/>' +
        '<circle cx="5.5" cy="10.8" r="0.28" fill="#1a1408"/>' +
        '<path d="M4.5 12 L2.5 13.5" stroke="#f0e8d8" stroke-width="0.55" stroke-linecap="round"/>' +
        '<line x1="18" y1="13" x2="19.5" y2="15" stroke="#5a5248" stroke-width="0.6" stroke-linecap="round"/>',

      // Lion — Kenya (Maasai Mara), full side-profile body
      lion:
        '<ellipse cx="11" cy="22.3" rx="9" ry="1" fill="#a88848" fill-opacity="0.4"/>' +
        '<path d="M4 21 Q3 15 6 13 Q6 10 9 9.5 L14 9.5 Q18 10 19 14 Q19.5 17 18 21 Z" fill="#d8a052"/>' +
        '<path d="M19 15 Q22.5 15.5 21.8 19.5" fill="none" stroke="#d8a052" stroke-width="1.1" stroke-linecap="round"/>' +
        '<circle cx="21.8" cy="19.7" r="0.8" fill="#96501f"/>' +
        '<rect x="6" y="19" width="1.6" height="3.3" rx="0.4" fill="#c4913f"/>' +
        '<rect x="10.5" y="19.3" width="1.6" height="3" rx="0.4" fill="#c4913f"/>' +
        '<rect x="15" y="19" width="1.6" height="3.3" rx="0.4" fill="#c4913f"/>' +
        '<rect x="17.2" y="18.6" width="1.6" height="3.7" rx="0.4" fill="#c4913f"/>' +
        '<circle cx="8.2" cy="9" r="4.3" fill="#96501f"/>' +
        '<circle cx="8.2" cy="9" r="3.1" fill="#d8a052"/>' +
        '<circle cx="5.7" cy="6.3" r="1" fill="#96501f"/>' +
        '<circle cx="10.6" cy="6.3" r="1" fill="#96501f"/>' +
        '<circle cx="6.8" cy="9.2" r="0.35" fill="#2a1608"/>' +
        '<circle cx="9.6" cy="9.2" r="0.35" fill="#2a1608"/>' +
        '<path d="M7.8 10.4 L8.2 11 L8.6 10.4 Z" fill="#2a1608"/>' +
        '<line x1="8.2" y1="11" x2="8.2" y2="11.6" stroke="#2a1608" stroke-width="0.3"/>',
    };

    export const POINTS = [
      { icon: 'goldengate', lonlat: [-122.4194, 37.7749], delay: 0.04 },
      { icon: 'maple',      lonlat: [ -95.0000, 55.0000], delay: 0.11 },
      { icon: 'liberty',    lonlat: [ -74.0445, 40.6892], delay: 0.18 },
      { icon: 'chichen',    lonlat: [ -88.5687, 20.6843], delay: 0.25 },
      { icon: 'moai',       lonlat: [-109.3497,-27.1127], delay: 0.32 },
      { icon: 'machu',      lonlat: [ -72.5450,-13.1631], delay: 0.39 },
      { icon: 'christ',     lonlat: [ -43.2105,-22.9519], delay: 0.46 },
      { icon: 'obelisk',    lonlat: [ -58.3816,-34.6037], delay: 0.53 },
      { icon: 'bigben',     lonlat: [  -2.5000, 54.5000], delay: 0.60 },
      { icon: 'eiffel',     lonlat: [   2.3522, 48.8566], delay: 0.67 },
      { icon: 'colosseum',  lonlat: [  12.4922, 41.8902], delay: 0.74 },
      { icon: 'basil',      lonlat: [  37.6231, 55.7525], delay: 0.81 },
      { icon: 'hassan',     lonlat: [  -7.6326, 33.6084], delay: 0.86 },
      { icon: 'djenne',     lonlat: [  -4.5500, 13.9100], delay: 0.89 },
      { icon: 'mask',       lonlat: [   5.0000,  6.0000], delay: 0.92 },
      { icon: 'pyramid',    lonlat: [  31.1342, 29.9792], delay: 0.98 },
      { icon: 'maasai',     lonlat: [  30.0000,  8.0000], delay: 1.01 },
      { icon: 'lalibela',   lonlat: [  38.7000, 12.0300], delay: 1.04 },
      { icon: 'mecca',      lonlat: [  39.8262, 21.4225], delay: 1.07 },
      { icon: 'baobab',     lonlat: [  44.4181,-20.2546], delay: 1.19 },
      { icon: 'table',      lonlat: [  18.4232,-33.9249], delay: 1.22 },
      { icon: 'burj',       lonlat: [  55.2708, 25.2048], delay: 1.30 },
      { icon: 'taj',        lonlat: [  78.0421, 27.1751], delay: 1.37 },
      { icon: 'ger',        lonlat: [ 106.9057, 47.8864], delay: 1.44 },
      { icon: 'angkor',     lonlat: [ 103.8670, 13.4125], delay: 1.51 },
      { icon: 'borobudur',  lonlat: [ 110.2038, -7.6079], delay: 1.58 },
      { icon: 'pagoda',     lonlat: [ 116.4074, 39.9042], delay: 1.65 },
      { icon: 'fuji',       lonlat: [ 138.7274, 35.3606], delay: 1.72 },
      { icon: 'opera',      lonlat: [ 151.2153,-33.8568], delay: 1.79 },
      { icon: 'istanbul',   lonlat: [  28.9784, 41.0082], delay: 1.85 },
      { icon: 'helsinki',   lonlat: [  24.9384, 60.1699], delay: 1.90 },
      { icon: 'viking',     lonlat: [   5.3221, 60.3913], delay: 1.95 },
      { icon: 'kiwi',       lonlat: [ 174.7645,-36.8485], delay: 2.00 },
      { icon: 'coffee',     lonlat: [ -74.0721,  4.7110], delay: 2.05 },
      { icon: 'elephant',   lonlat: [  98.3923,  7.8804], delay: 2.10 },
      { icon: 'lion',       lonlat: [  35.0000, -1.0000], delay: 2.15 },
      // The ground itself. Placed on the region each one IS, not on the
      // country that happens to contain it.
      { icon: 'rockies',    lonlat: [-110.5000, 44.0000], delay: 2.20 },
      { icon: 'andes',      lonlat: [ -70.0000,-32.0000], delay: 2.24 },
      { icon: 'amazon',     lonlat: [ -62.0000, -4.0000], delay: 2.28 },
      { icon: 'alps',       lonlat: [  13.4000, 47.2000], delay: 2.32 },
      { icon: 'taiga',      lonlat: [  16.0000, 64.5000], delay: 2.36 },
      { icon: 'sahara',     lonlat: [  13.0000, 23.0000], delay: 2.40 },
      { icon: 'congo',      lonlat: [  22.0000,  0.5000], delay: 2.44 },
      { icon: 'arabian',    lonlat: [  50.0000, 20.0000], delay: 2.48 },
      { icon: 'himalaya',   lonlat: [  86.9000, 28.0000], delay: 2.52 },
      { icon: 'outback',    lonlat: [ 133.0000,-24.0000], delay: 2.56 },
    ];

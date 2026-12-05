import type { WorkTypologyId } from "./contractorData";

interface BlueprintVisualProps {
  typology: WorkTypologyId;
  title: string;
}

export default function BlueprintVisual({
  typology,
  title,
}: BlueprintVisualProps) {
  return (
    <svg
      viewBox="0 0 420 220"
      width={420}
      height={220}
      role="img"
      aria-label={`Skematik arsitektur untuk ${title}`}
      style={{
        width: "100%",
        height: "auto",
        display: "block",
        backgroundColor: "#FAF8F4",
        borderRadius: "8px",
        border: "1px solid #DED8CE",
      }}
    >
      {/* Architectural reference grid lines */}
      <g stroke="#E7E1D6" strokeWidth="1">
        <line x1="0" y1="55" x2="420" y2="55" />
        <line x1="0" y1="110" x2="420" y2="110" />
        <line x1="0" y1="165" x2="420" y2="165" />
        <line x1="105" y1="0" x2="105" y2="220" />
        <line x1="210" y1="0" x2="210" y2="220" />
        <line x1="315" y1="0" x2="315" y2="220" />
      </g>

      {typology === "renovasi-rumah" && (
        <g>
          {/* Cross-section gable & open living slab */}
          <rect
            x="48"
            y="84"
            width="324"
            height="100"
            fill="#FFFFFF"
            stroke="#1B1917"
            strokeWidth="2"
          />
          <polygon
            points="36,84 210,28 384,84"
            fill="#EDE7DC"
            stroke="#1B1917"
            strokeWidth="2"
          />
          {/* Structural column & wide glazing zone */}
          <rect
            x="170"
            y="108"
            width="136"
            height="76"
            fill="#E5DFD3"
            stroke="#8A3C1E"
            strokeWidth="1.5"
          />
          <line
            x1="238"
            y1="108"
            x2="238"
            y2="184"
            stroke="#1B1917"
            strokeWidth="1.5"
          />
          <rect x="74" y="108" width="64" height="76" fill="#C8A67D" opacity="0.55" stroke="#1B1917" strokeWidth="1.5" />
          {/* Dimension line */}
          <line x1="48" y1="198" x2="372" y2="198" stroke="#8A3C1E" strokeWidth="1" />
          <text x="150" y="212" fontSize="10" fontWeight="600" fill="#4A453E">
            ELEVASI STRUKTUR &amp; BUKAAN CAHAYA
          </text>
        </g>
      )}

      {typology === "interior-custom" && (
        <g>
          {/* Full-height kitchen / wardrobe elevation */}
          <rect
            x="56"
            y="36"
            width="308"
            height="148"
            fill="#FFFFFF"
            stroke="#1B1917"
            strokeWidth="2"
          />
          {/* Upper cabinets */}
          <rect x="68" y="46" width="90" height="44" fill="#EDE7DC" stroke="#1B1917" strokeWidth="1.5" />
          <rect x="164" y="46" width="90" height="44" fill="#EDE7DC" stroke="#1B1917" strokeWidth="1.5" />
          <rect x="260" y="46" width="92" height="130" fill="#C8A67D" opacity="0.6" stroke="#1B1917" strokeWidth="1.5" />
          {/* Backsplash warm terracotta accent */}
          <rect x="68" y="96" width="186" height="24" fill="#A44A28" opacity="0.22" stroke="#8A3C1E" strokeWidth="1" />
          {/* Base cabinets + counter slab */}
          <line x1="64" y1="124" x2="256" y2="124" stroke="#1B1917" strokeWidth="3" />
          <rect x="68" y="128" width="60" height="48" fill="#F5F3EE" stroke="#1B1917" strokeWidth="1.5" />
          <rect x="132" y="128" width="60" height="48" fill="#F5F3EE" stroke="#1B1917" strokeWidth="1.5" />
          <rect x="196" y="128" width="58" height="48" fill="#F5F3EE" stroke="#1B1917" strokeWidth="1.5" />
          <text x="128" y="206" fontSize="10" fontWeight="600" fill="#4A453E">
            MODUL KABINET WORKSHOP &amp; LED TRACK
          </text>
        </g>
      )}

      {typology === "komersial-kantor" && (
        <g>
          {/* Plan view zoning for cafe / office fit-out */}
          <rect
            x="44"
            y="36"
            width="332"
            height="148"
            fill="#FFFFFF"
            stroke="#1B1917"
            strokeWidth="2"
          />
          {/* Meeting glass partition */}
          <rect
            x="56"
            y="48"
            width="124"
            height="124"
            fill="#EDE7DC"
            stroke="#1B1917"
            strokeWidth="1.5"
          />
          <rect x="86" y="84" width="64" height="52" rx="4" fill="#C8A67D" stroke="#1B1917" strokeWidth="1.5" />
          {/* Service bar / workstation island */}
          <rect x="210" y="54" width="144" height="36" fill="#A44A28" opacity="0.2" stroke="#8A3C1E" strokeWidth="1.5" />
          <rect x="210" y="114" width="66" height="48" fill="#F5F3EE" stroke="#1B1917" strokeWidth="1.5" />
          <rect x="288" y="114" width="66" height="48" fill="#F5F3EE" stroke="#1B1917" strokeWidth="1.5" />
          {/* Flow path dashed */}
          <line
            x1="186"
            y1="102"
            x2="356"
            y2="102"
            stroke="#8A3C1E"
            strokeWidth="1.5"
            strokeDasharray="5 4"
          />
          <text x="132" y="206" fontSize="10" fontWeight="600" fill="#4A453E">
            DENAH ZONASI AKUSTIK &amp; ALUR KERJA
          </text>
        </g>
      )}
    </svg>
  );
}

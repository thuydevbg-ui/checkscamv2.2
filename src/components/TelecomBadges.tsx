import React from 'react';
import { Globe2 } from 'lucide-react';
import { getPhoneInfo, GOV_NUMBERS } from '../data/phoneIntelligence';
import {
  CARRIER_LOGOS,
  CAT_IMG,
  INFO_SRC,
  POLICE_SRC,
  VB_SRC,
  VERI_SRC,
} from '../data/brandAssets';

const LOGO_KEY: Record<string, string> = {
  Viettel: 'Viettel',
  MobiFone: 'MobiFone',
  VinaPhone: 'VinaPhone',
  Vietnamobile: 'Vietnamobile',
  Gmobile: 'Gmobile',
  iTel: 'iTel',
};

export const CarrierIcon: React.FC<{ phone: string; size?: 'sm' | 'md' }> = ({
  phone,
  size = 'sm',
}) => {
  if (GOV_NUMBERS[phone]) return null;
  const info = getPhoneInfo(phone);
  const carrierName = info.carrier;
  const logoKey = LOGO_KEY[carrierName];
  const logo = logoKey ? CARRIER_LOGOS[logoKey] : undefined;

  if (logo) {
    return (
      <span
        className={`ci lg ${size === 'md' ? 'md' : ''}`}
        title={carrierName}
      >
        <img src={logo} alt={carrierName} />
      </span>
    );
  }
  if (info.type === 'spoof') {
    return (
      <span className="ci txt bad" title="Giả mạo">
        !
      </span>
    );
  }
  if (info.cc !== '84') {
    return (
      <span className="ci txt" title={info.country}>
        +{info.cc}
      </span>
    );
  }
  if (info.type === 'landline') {
    return (
      <span className="ci txt" title="Số cố định">
        ☎
      </span>
    );
  }
  if (info.type === 'service') {
    return (
      <span className="ci txt" title="Tổng đài">
        {phone.slice(0, 4)}
      </span>
    );
  }
  return (
    <span className="ci txt" title={carrierName}>
      {carrierName === 'Không rõ' ? '?' : carrierName.slice(0, 2).toUpperCase()}
    </span>
  );
};

export const VerifiedBadge: React.FC<{ title?: string }> = ({
  title = 'Số chính thức của cơ quan nhà nước',
}) => (
  <img
    className="vbadge"
    src={VERI_SRC}
    alt="Đã xác thực"
    title={title}
  />
);

export const GovCardIcon: React.FC<{ label?: string }> = ({ label }) => {
  const isPolice = Boolean(label && /Công an|Cảnh sát/.test(label));
  return <img src={isPolice ? POLICE_SRC : VERI_SRC} alt="" aria-hidden="true" />;
};

export const CategoryBadgeIcon: React.FC<{
  category?: string;
  fallback: React.ReactNode;
}> = ({ category, fallback }) => {
  const src = category ? CAT_IMG[category] : undefined;
  if (src) {
    return <img className="pbadge" src={src} alt="" aria-hidden="true" />;
  }
  return <>{fallback}</>;
};

export const ContributorVerifiedBadge: React.FC<{ title?: string }> = ({
  title = 'Thành viên xác thực',
}) => (
  <span className="cm-v cm-g" title={title}>
    <img src={VB_SRC} alt="Đã xác thực" />
  </span>
);

export const LegalInfoIcon: React.FC = () => (
  <img className="lw-i" alt="" aria-hidden="true" src={INFO_SRC} />
);

// SVG helpers for crisp country flags (ported directly from app_2201d388.html)
const starPoints = (cx: number, cy: number, r: number) =>
  [0, 1, 2, 3, 4]
    .map((i) => {
      const a = (Math.PI / 180) * (-90 + i * 144);
      return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
    })
    .join(' ');

const Star: React.FC<{ cx: number; cy: number; r: number; fill?: string }> = ({
  cx,
  cy,
  r,
  fill = '#fff',
}) => <polygon fill={fill} points={starPoints(cx, cy, r)} />;

const Stripes: React.FC<{ a: string; b: string; n: number }> = ({ a, b, n }) => (
  <>
    {Array.from({ length: n }, (_, i) => (
      <rect
        key={i}
        x={0}
        y={(i * 20) / n}
        width={30}
        height={20 / n + 0.05}
        fill={i % 2 ? b : a}
      />
    ))}
  </>
);

const Horiz3: React.FC<{ a: string; b: string; c: string }> = ({ a, b, c }) => (
  <>
    <rect x={0} y={0} width={30} height={6.7} fill={a} />
    <rect x={0} y={6.7} width={30} height={6.7} fill={b} />
    <rect x={0} y={13.3} width={30} height={6.7} fill={c} />
  </>
);

const Vert3: React.FC<{ a: string; b: string; c: string }> = ({ a, b, c }) => (
  <>
    <rect x={0} y={0} width={10} height={20} fill={a} />
    <rect x={10} y={0} width={10} height={20} fill={b} />
    <rect x={20} y={0} width={10} height={20} fill={c} />
  </>
);

const renderFlagContent = (cc: string): React.ReactNode | null => {
  switch (cc) {
    case '84':
      return (
        <>
          <rect x={0} y={0} width={30} height={20} fill="#da251d" />
          <Star cx={15} cy={10.5} r={6.2} fill="#ffff00" />
        </>
      );
    case '855':
      return (
        <>
          <rect x={0} y={0} width={30} height={20} fill="#032ea1" />
          <rect x={0} y={5} width={30} height={10} fill="#e00025" />
          <rect x={10} y={7} width={10} height={6} fill="#fff" />
          <rect x={12.5} y={5.4} width={5} height={2.2} fill="#fff" />
        </>
      );
    case '95':
      return (
        <>
          <Horiz3 a="#fecb00" b="#34b233" c="#ea2839" />
          <Star cx={15} cy={10.6} r={6.6} />
        </>
      );
    case '856':
      return (
        <>
          <rect x={0} y={0} width={30} height={20} fill="#ce1126" />
          <rect x={0} y={5} width={30} height={10} fill="#002868" />
          <circle cx={15} cy={10} r={3.8} fill="#fff" />
        </>
      );
    case '66':
      return (
        <>
          <rect x={0} y={0} width={30} height={20} fill="#a51931" />
          <rect x={0} y={3.3} width={30} height={13.4} fill="#f4f5f8" />
          <rect x={0} y={6.7} width={30} height={6.6} fill="#2d2a4a" />
        </>
      );
    case '63':
      return (
        <>
          <rect x={0} y={0} width={30} height={10} fill="#0038a8" />
          <rect x={0} y={10} width={30} height={10} fill="#ce1126" />
          <polygon points="0,0 17,10 0,20" fill="#fff" />
          <circle cx={4.8} cy={10} r={2.4} fill="#fcd116" />
        </>
      );
    case '62':
      return (
        <>
          <rect x={0} y={0} width={30} height={10} fill="#e70011" />
          <rect x={0} y={10} width={30} height={10} fill="#fff" />
        </>
      );
    case '60':
      return (
        <>
          <Stripes a="#cc0001" b="#fff" n={7} />
          <rect x={0} y={0} width={15} height={10.3} fill="#010066" />
          <circle cx={6} cy={5.1} r={3.2} fill="#fc0" />
          <circle cx={7.1} cy={5.1} r={2.6} fill="#010066" />
          <Star cx={10.6} cy={5.1} r={1.9} fill="#fc0" />
        </>
      );
    case '86':
      return (
        <>
          <rect x={0} y={0} width={30} height={20} fill="#de2910" />
          <Star cx={5.5} cy={5.5} r={3.2} fill="#ffde00" />
          <Star cx={10.5} cy={2.5} r={1} fill="#ffde00" />
          <Star cx={12.5} cy={5} r={1} fill="#ffde00" />
          <Star cx={12.5} cy={8.2} r={1} fill="#ffde00" />
          <Star cx={10.5} cy={10.6} r={1} fill="#ffde00" />
        </>
      );
    case '224':
      return <Vert3 a="#ce1126" b="#fcd116" c="#009460" />;
    case '231':
      return (
        <>
          <Stripes a="#bf0a30" b="#fff" n={7} />
          <rect x={0} y={0} width={10} height={10.3} fill="#002868" />
          <Star cx={5} cy={5.2} r={3.2} />
        </>
      );
    case '252':
      return (
        <>
          <rect x={0} y={0} width={30} height={20} fill="#4189dd" />
          <Star cx={15} cy={10.6} r={5.8} />
        </>
      );
    case '232':
      return <Horiz3 a="#1eb53a" b="#fff" c="#0072c6" />;
    case '247':
      return (
        <>
          <rect x={0} y={0} width={30} height={20} fill="#00247d" />
          <rect x={0} y={0} width={15} height={10} fill="#fff" />
          <rect x={6.5} y={0} width={2} height={10} fill="#cf142b" />
          <rect x={0} y={4} width={15} height={2} fill="#cf142b" />
        </>
      );
    case '373':
      return <Vert3 a="#0046ae" b="#ffd200" c="#cc092f" />;
    case '370':
      return <Horiz3 a="#fdb913" b="#006a44" c="#c1272d" />;
    case '371':
      return (
        <>
          <rect x={0} y={0} width={30} height={20} fill="#9e3039" />
          <rect x={0} y={8.3} width={30} height={3.4} fill="#fff" />
        </>
      );
    case '375':
      return (
        <>
          <rect x={0} y={0} width={30} height={13.4} fill="#cf101a" />
          <rect x={0} y={13.4} width={30} height={6.6} fill="#007c30" />
          <rect x={0} y={0} width={4} height={20} fill="#fff" />
          <path d="M2 0v20" stroke="#cf101a" strokeWidth={1.8} strokeDasharray="2 1.4" />
        </>
      );
    case '381':
      return <Horiz3 a="#c6363c" b="#0c4076" c="#fff" />;
    case '216':
      return (
        <>
          <rect x={0} y={0} width={30} height={20} fill="#e70013" />
          <circle cx={15} cy={10} r={5.4} fill="#fff" />
          <circle cx={14.3} cy={10} r={3.6} fill="#e70013" />
          <circle cx={15.3} cy={10} r={2.9} fill="#fff" />
          <Star cx={15.9} cy={10} r={1.7} fill="#e70013" />
        </>
      );
    case '255':
      return (
        <>
          <rect x={0} y={0} width={30} height={20} fill="#00a3dd" />
          <polygon points="0,0 30,0 0,20" fill="#1eb53a" />
          <line x1={-2} y1={22} x2={32} y2={-2} stroke="#fcd116" strokeWidth={7.5} />
          <line x1={-2} y1={22} x2={32} y2={-2} stroke="#000" strokeWidth={4.8} />
        </>
      );
    case '56':
      return (
        <>
          <rect x={0} y={0} width={30} height={10} fill="#fff" />
          <rect x={0} y={10} width={30} height={10} fill="#d52b1e" />
          <rect x={0} y={0} width={10} height={10} fill="#0039a6" />
          <Star cx={5} cy={5.2} r={2.7} />
        </>
      );
    case '7':
      return <Horiz3 a="#fff" b="#0039a6" c="#d52b1e" />;
    case '91':
      return (
        <>
          <Horiz3 a="#ff9933" b="#fff" c="#138808" />
          <circle cx={15} cy={10} r={2.6} fill="none" stroke="#000080" strokeWidth={0.9} />
        </>
      );
    case '234':
      return <Vert3 a="#008751" b="#fff" c="#008751" />;
    case '92':
      return (
        <>
          <rect x={0} y={0} width={30} height={20} fill="#01411c" />
          <rect x={0} y={0} width={7.5} height={20} fill="#fff" />
          <circle cx={18.5} cy={10} r={5.4} fill="#fff" />
          <circle cx={20.2} cy={9} r={4.5} fill="#01411c" />
          <Star cx={21.5} cy={7.6} r={1.8} />
        </>
      );
    case '55':
      return (
        <>
          <rect x={0} y={0} width={30} height={20} fill="#009c3b" />
          <polygon points="15,2 27.5,10 15,18 2.5,10" fill="#ffdf00" />
          <circle cx={15} cy={10} r={4.5} fill="#002776" />
          <path d="M10.7 9.2q4.6-1.2 8.8 1.2" stroke="#fff" strokeWidth={0.9} fill="none" />
        </>
      );
    case '1':
      return (
        <>
          <Stripes a="#b22234" b="#fff" n={7} />
          <rect x={0} y={0} width={13} height={10.9} fill="#3c3b6e" />
          {[
            [3, 2.5],
            [7, 2.5],
            [11, 2.5],
            [5, 5.5],
            [9, 5.5],
            [3, 8.5],
            [7, 8.5],
            [11, 8.5],
          ].map(([x, y], idx) => (
            <circle key={idx} cx={x} cy={y} r={0.75} fill="#fff" />
          ))}
        </>
      );
    case '44':
      return (
        <>
          <rect x={0} y={0} width={30} height={20} fill="#012169" />
          <path d="M0 0L30 20M30 0L0 20" stroke="#fff" strokeWidth={4} />
          <path d="M0 0L30 20M30 0L0 20" stroke="#c8102e" strokeWidth={1.5} />
          <rect x={12} y={0} width={6} height={20} fill="#fff" />
          <rect x={0} y={7} width={30} height={6} fill="#fff" />
          <rect x={13} y={0} width={4} height={20} fill="#c8102e" />
          <rect x={0} y={8} width={30} height={4} fill="#c8102e" />
        </>
      );
    case '81':
      return (
        <>
          <rect x={0} y={0} width={30} height={20} fill="#fff" />
          <circle cx={15} cy={10} r={6} fill="#bc002d" />
        </>
      );
    case '82':
      return (
        <>
          <rect x={0} y={0} width={30} height={20} fill="#fff" />
          <path d="M9.8 10a5.2 5.2 0 0 1 10.4 0z" fill="#cd2e3a" />
          <path d="M9.8 10a5.2 5.2 0 0 0 10.4 0z" fill="#0047a0" />
          <rect x={3} y={3} width={4} height={0.8} fill="#000" />
          <rect x={3} y={5} width={4} height={0.8} fill="#000" />
          <rect x={23} y={3} width={4} height={0.8} fill="#000" />
          <rect x={23} y={5} width={4} height={0.8} fill="#000" />
          <rect x={3} y={14.2} width={4} height={0.8} fill="#000" />
          <rect x={3} y={16.2} width={4} height={0.8} fill="#000" />
          <rect x={23} y={14.2} width={4} height={0.8} fill="#000" />
          <rect x={23} y={16.2} width={4} height={0.8} fill="#000" />
        </>
      );
    case '65':
      return (
        <>
          <rect x={0} y={0} width={30} height={10} fill="#ed2939" />
          <rect x={0} y={10} width={30} height={10} fill="#fff" />
          <circle cx={7} cy={5} r={3.3} fill="#fff" />
          <circle cx={8.5} cy={5} r={3} fill="#ed2939" />
          <Star cx={12} cy={3.6} r={1} />
          <Star cx={14.6} cy={5.4} r={1} />
          <Star cx={13.6} cy={8} r={1} />
          <Star cx={10.4} cy={8} r={1} />
        </>
      );
    case '61':
      return (
        <>
          <rect x={0} y={0} width={30} height={20} fill="#00008b" />
          <rect x={0} y={0} width={15} height={10} fill="#012169" />
          <path d="M0 0L15 10M15 0L0 10" stroke="#fff" strokeWidth={2} />
          <rect x={6} y={0} width={3} height={10} fill="#fff" />
          <rect x={0} y={3.5} width={15} height={3} fill="#fff" />
          <rect x={6.7} y={0} width={1.6} height={10} fill="#c8102e" />
          <rect x={0} y={4.2} width={15} height={1.6} fill="#c8102e" />
          <Star cx={7.5} cy={15.2} r={2.5} />
          <Star cx={22} cy={4} r={1.5} />
          <Star cx={25.5} cy={9} r={1.5} />
          <Star cx={20.5} cy={12.5} r={1.5} />
          <Star cx={24} cy={16.5} r={1.5} />
        </>
      );
    case '49':
      return <Horiz3 a="#000" b="#dd0000" c="#ffce00" />;
    case '33':
      return <Vert3 a="#0055a4" b="#fff" c="#ef4135" />;
    default:
      return null;
  }
};

export const CountryFlag: React.FC<{ cc: string; country: string }> = ({ cc, country }) => {
  const content = renderFlagContent(cc);
  if (!content) {
    return (
      <span className="flag fb" role="img" aria-label="Quốc tế" title={country}>
        <Globe2 />
      </span>
    );
  }

  return (
    <span
      className="flag"
      role="img"
      aria-label={`Quốc kỳ ${country}`}
      title={country}
    >
      <svg viewBox="0 0 30 20" preserveAspectRatio="none" aria-hidden="true">
        {content}
      </svg>
    </span>
  );
};

import * as L from 'lucide';

// Lucide icon nodes rendered as Preact SVG. Only imported icons are bundled.
const USED = {
  Flame: L.Flame, Droplet: L.Droplet, Zap: L.Zap, Thermometer: L.Thermometer, Fuel: L.Fuel, Siren: L.Siren,
  ShieldCheck: L.ShieldCheck, House: L.House, Activity: L.Activity, ChartLine: L.ChartLine, Settings: L.Settings,
  Bell: L.Bell, Wifi: L.Wifi, WifiOff: L.WifiOff, X: L.X, Check: L.Check, TriangleAlert: L.TriangleAlert,
  CircleCheck: L.CircleCheck, Phone: L.Phone, Lock: L.Lock, LockOpen: L.LockOpen, ChevronRight: L.ChevronRight,
  Battery: L.Battery, Radio: L.Radio, Cpu: L.Cpu, Cloud: L.Cloud, Clock: L.Clock, Volume2: L.Volume2,
  Vibrate: L.Vibrate, FlaskConical: L.FlaskConical, Info: L.Info, Play: L.Play, RotateCcw: L.RotateCcw,
  Gauge: L.Gauge, ArrowLeft: L.ArrowLeft, Sparkles: L.Sparkles, Smartphone: L.Smartphone, History: L.History,
  Wrench: L.Wrench, Plug: L.Plug, Sofa: L.Sofa, Bed: L.Bed, Bath: L.Bath, CookingPot: L.CookingPot, PlugZap: L.PlugZap,
  Brain: L.Brain, Radar: L.Radar, Hand: L.Hand, CloudOff: L.CloudOff, Database: L.Database, Users: L.Users, Pencil: L.Pencil,
  ShieldAlert: L.ShieldAlert, PhoneCall: L.PhoneCall, Ambulance: L.Ambulance, Trash2: L.Trash2, Server: L.Server, Router: L.Router,
  BellRing: L.BellRing, MapPin: L.MapPin, Timer: L.Timer, Rotate3d: L.Rotate3d, Signal: L.Signal, Moon: L.Moon, Waves: L.Waves, ChevronDown: L.ChevronDown, VolumeX: L.VolumeX, Eye: L.Eye, Download: L.Download, Trophy: L.Trophy, Medal: L.Medal, Building2: L.Building2, Lamp: L.Lamp,
};

export function Icon({ name, size = 22, stroke = 1.8, color = 'currentColor', class: cls, style }) {
  const node = USED[name] || USED.Info;
  return (
    <svg class={cls} style={style} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color}
      stroke-width={stroke} stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      {node.map(([tag, attrs], i) => {
        const T = tag; return <T key={i} {...attrs} />;
      })}
    </svg>
  );
}

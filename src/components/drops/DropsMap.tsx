import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Drop } from '@/services/dropsApi';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

const DropsMap = ({ drops, center, onOpen }: { drops: Drop[]; center: { lat: number; lng: number } | null; onOpen: (id: string) => void }) => {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!el.current || map.current) return;
    map.current = L.map(el.current, { zoomControl: false }).setView(center ? [center.lat, center.lng] : [20.59, 78.96], center ? 12 : 4);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '© OpenStreetMap', maxZoom: 19 }).addTo(map.current);
    layer.current = L.layerGroup().addTo(map.current);
    return () => { map.current?.remove(); map.current = null; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (center && map.current) map.current.setView([center.lat, center.lng], 12); }, [center]);

  useEffect(() => {
    if (!layer.current) return;
    layer.current.clearLayers();
    if (center) L.circleMarker([center.lat, center.lng], { radius: 7, color: '#1E1E1E', fillColor: '#FFC93C', fillOpacity: 1 }).addTo(layer.current);
    drops.filter((d) => d.lat != null && d.lng != null).forEach((d) => {
      const img = d.cover_url ? `<img src="${esc(d.cover_url)}" style="width:100%;height:100%;object-fit:cover"/>` : '<div style="font-size:22px;line-height:44px;text-align:center">📍</div>';
      const icon = L.divIcon({ className: '', iconSize: [48, 64], iconAnchor: [24, 48],
        html: `<div style="width:48px;height:48px;border-radius:50%;overflow:hidden;border:3px solid #FFC93C;background:#1E1E1E">${img}</div><div style="font-size:10px;font-weight:700;text-align:center;background:#fff;border-radius:6px;padding:0 3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(d.title)}</div>` });
      L.marker([d.lat!, d.lng!], { icon }).on('click', () => onOpen(d.id)).addTo(layer.current!);
    });
  }, [drops, center, onOpen]);

  return <div ref={el} className="w-full h-[60vh] rounded-2xl overflow-hidden z-0" />;
};

export default DropsMap;

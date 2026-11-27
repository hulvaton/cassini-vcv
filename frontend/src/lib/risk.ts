// INTERIM risk scoring, done in the browser until the backend takes over.
// It only uses facts the AIS feed itself states. It never marks a real vessel
// as sanctioned: that needs a real sanctions list, which the backend will supply.

import type { RawVessel, RiskFactor, RiskLevel, Vessel } from '../types';
import { flagFromMmsi } from './flags';

const RUSSIAN_PORT = /\bRU\s?[A-Z]{3}\b|UST[\s.-]?LUGA|PRIMORSK|VYSOTSK|VYBORG|PETERSBURG/i;

export function typeLabel(shipType: number | null): string {
  if (shipType == null) return 'Unknown type';
  if (shipType >= 80 && shipType <= 89) return 'Tanker';
  if (shipType >= 70 && shipType <= 79) return 'Cargo ship';
  if (shipType >= 60 && shipType <= 69) return 'Passenger ship';
  if (shipType >= 40 && shipType <= 49) return 'High-speed craft';
  if (shipType === 30) return 'Fishing vessel';
  if (shipType === 31 || shipType === 32 || shipType === 52) return 'Tug';
  if (shipType === 50) return 'Pilot vessel';
  if (shipType === 51) return 'Search and rescue vessel';
  if (shipType === 53) return 'Port tender';
  if (shipType === 55) return 'Law enforcement vessel';
  if (shipType === 33) return 'Dredger';
  if (shipType === 35) return 'Military vessel';
  return 'Other vessel';
}

export function levelFor(score: number): RiskLevel {
  return score >= 60 ? 'high' : score >= 30 ? 'elevated' : 'low';
}

export function scoreVessel(raw: RawVessel, sanctioned: boolean | null = null): Vessel {
  const factors: RiskFactor[] = [];
  const isTanker = raw.shipType != null && raw.shipType >= 80 && raw.shipType <= 89;
  if (sanctioned) factors.push({ id: 'sanctions', label: 'On the EU sanctions list', points: 40 });
  if (isTanker) factors.push({ id: 'tanker', label: 'Tanker', points: 15 });
  if (raw.destination && RUSSIAN_PORT.test(raw.destination)) {
    factors.push({ id: 'ru-port', label: 'Stated destination is a Russian port', points: 15 });
  }
  const riskScore = Math.min(100, factors.reduce((sum, f) => sum + f.points, 0));
  return {
    ...raw,
    flag: flagFromMmsi(raw.mmsi),
    typeLabel: typeLabel(raw.shipType),
    builtYear: null,
    sanctioned,
    riskScore,
    riskLevel: levelFor(riskScore),
    riskFactors: factors,
    synthetic: false,
  };
}

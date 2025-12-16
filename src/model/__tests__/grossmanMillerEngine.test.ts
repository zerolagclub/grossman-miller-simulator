/**
 * Unit Tests for Grossman-Miller Model Engine
 * Tests against PRD Section 9.5 verification cases
 */

import { describe, test, expect } from 'vitest';
import {
  runSimulation,
  computeEquilibrium,
  computeAutocorrelation,
  solveEndogenousN,
  computeExpectedExcessReturn,
} from '../grossmanMillerEngine';
import { ModelParams, DEFAULT_PARAMS } from '../types';

describe('Basic equilibrium without fees', () => {
  const params: ModelParams = {
    n: 5,
    i: 10,
    mu: 100,
    sigma: 2,
    a: 0.01,
    W0: 10000,
    eta: 0,
    c: 0,
  };

  test('S1 calculation matches PRD Section 9.5', () => {
    // S_1 = 100 - (0.01 * 4 * 10) / 6 = 100 - 0.0667 = 99.9333
    const eq = computeEquilibrium(params);
    expect(eq.S1).toBeCloseTo(99.9333, 4);
  });

  test('Per-MM holdings match PRD Section 9.5', () => {
    // q_1^MM = 10/6 = 1.6667
    const eq = computeEquilibrium(params);
    expect(eq.q1_MM).toBeCloseTo(1.6667, 4);
  });

  test('LT1 holdings match PRD Section 9.5', () => {
    // q_1^LT1 = 10/6 = 1.6667
    const eq = computeEquilibrium(params);
    expect(eq.q1_LT1).toBeCloseTo(1.6667, 4);
  });

  test('Immediacy calculation', () => {
    // Immediacy = 5/6 = 0.8333
    const eq = computeEquilibrium(params);
    expect(eq.immediacy).toBeCloseTo(0.8333, 4);
  });

  test('Liquidity discount calculation', () => {
    const eq = computeEquilibrium(params);
    expect(eq.liquidityDiscount).toBeCloseTo(0.0667, 4);
    expect(eq.riskComponent).toBeCloseTo(0.0667, 4);
    expect(eq.feeComponent).toBe(0);
  });
});

describe('Equilibrium with fees', () => {
  const params: ModelParams = {
    n: 5,
    i: 10,
    mu: 100,
    sigma: 2,
    a: 0.01,
    W0: 10000,
    eta: 0.5,
    c: 0,
  };

  test('S1 with fees matches PRD Section 9.5', () => {
    // S_1 = 99.9333 - (2 * 5/6) * 0.5 = 99.9333 - 0.8333 = 99.1
    const eq = computeEquilibrium(params);
    expect(eq.S1).toBeCloseTo(99.1, 4);
  });

  test('Fee component calculation', () => {
    const eq = computeEquilibrium(params);
    expect(eq.feeComponent).toBeCloseTo(0.8333, 4);
  });

  test('Risk component unchanged with fees', () => {
    const eq = computeEquilibrium(params);
    expect(eq.riskComponent).toBeCloseTo(0.0667, 4);
  });

  test('Total liquidity discount includes fee', () => {
    const eq = computeEquilibrium(params);
    // Total = 0.0667 + 0.8333 = 0.9
    expect(eq.liquidityDiscount).toBeCloseTo(0.9, 4);
  });
});

describe('Edge cases', () => {
  test('n=1: S1 = mu - (a * sigma^2 * i) / 2', () => {
    const params = { ...DEFAULT_PARAMS, n: 1 };
    const eq = computeEquilibrium(params);
    const expected = params.mu - (params.a * Math.pow(params.sigma, 2) * params.i) / 2;
    expect(eq.S1).toBeCloseTo(expected, 6);
  });

  test('n=1: immediacy = 0.5', () => {
    const params = { ...DEFAULT_PARAMS, n: 1 };
    const eq = computeEquilibrium(params);
    expect(eq.immediacy).toBeCloseTo(0.5, 6);
  });

  test('Large n approaches S1 = mu', () => {
    const params = { ...DEFAULT_PARAMS, n: 10000 };
    const eq = computeEquilibrium(params);
    expect(eq.S1).toBeCloseTo(params.mu, 2);
  });

  test('Large n: immediacy approaches 1', () => {
    const params = { ...DEFAULT_PARAMS, n: 10000 };
    const eq = computeEquilibrium(params);
    expect(eq.immediacy).toBeCloseTo(1, 3); // n/(n+1) = 10000/10001 = 0.9999
  });

  test('i=0: S1 = mu (no liquidity event)', () => {
    const params = { ...DEFAULT_PARAMS, i: 0 };
    const eq = computeEquilibrium(params);
    expect(eq.S1).toBe(params.mu);
  });

  test('i=0: liquidity discount = 0', () => {
    const params = { ...DEFAULT_PARAMS, i: 0 };
    const eq = computeEquilibrium(params);
    expect(eq.liquidityDiscount).toBe(0);
  });

  test('Negative i (LT1 buying)', () => {
    const params = { ...DEFAULT_PARAMS, i: -10 };
    const eq = computeEquilibrium(params);
    // Price should be above mu (LT1 pays premium to buy)
    expect(eq.S1).toBeGreaterThan(params.mu);
  });
});

describe('Monotonicity properties', () => {
  test('Increasing n decreases liquidity discount', () => {
    const base = { ...DEFAULT_PARAMS, n: 5 };
    const more = { ...DEFAULT_PARAMS, n: 20 };

    const eq1 = computeEquilibrium(base);
    const eq2 = computeEquilibrium(more);

    expect(eq2.liquidityDiscount).toBeLessThan(eq1.liquidityDiscount);
  });

  test('Increasing n increases immediacy', () => {
    const base = { ...DEFAULT_PARAMS, n: 5 };
    const more = { ...DEFAULT_PARAMS, n: 20 };

    const eq1 = computeEquilibrium(base);
    const eq2 = computeEquilibrium(more);

    expect(eq2.immediacy).toBeGreaterThan(eq1.immediacy);
  });

  test('Increasing sigma increases liquidity discount', () => {
    const low = { ...DEFAULT_PARAMS, sigma: 1 };
    const high = { ...DEFAULT_PARAMS, sigma: 5 };

    const eq1 = computeEquilibrium(low);
    const eq2 = computeEquilibrium(high);

    expect(eq2.liquidityDiscount).toBeGreaterThan(eq1.liquidityDiscount);
  });

  test('Increasing a (risk aversion) increases liquidity discount', () => {
    const low = { ...DEFAULT_PARAMS, a: 0.001 };
    const high = { ...DEFAULT_PARAMS, a: 0.1 };

    const eq1 = computeEquilibrium(low);
    const eq2 = computeEquilibrium(high);

    expect(eq2.liquidityDiscount).toBeGreaterThan(eq1.liquidityDiscount);
  });

  test('Increasing i increases liquidity discount', () => {
    const low = { ...DEFAULT_PARAMS, i: 5 };
    const high = { ...DEFAULT_PARAMS, i: 20 };

    const eq1 = computeEquilibrium(low);
    const eq2 = computeEquilibrium(high);

    expect(eq2.liquidityDiscount).toBeGreaterThan(eq1.liquidityDiscount);
  });

  test('Increasing eta increases liquidity discount', () => {
    const low = { ...DEFAULT_PARAMS, eta: 0 };
    const high = { ...DEFAULT_PARAMS, eta: 1 };

    const eq1 = computeEquilibrium(low);
    const eq2 = computeEquilibrium(high);

    expect(eq2.liquidityDiscount).toBeGreaterThan(eq1.liquidityDiscount);
  });
});

describe('Agent state consistency', () => {
  test('Market clearing at t=1', () => {
    const params = DEFAULT_PARAMS;
    const simulation = runSimulation(params, { deterministicPath: true });

    // Total bought by MMs = total sold by LT1
    const mmBought = params.n * simulation.equilibrium.q1_MM;
    const lt1Sold = params.i - simulation.equilibrium.q1_LT1;

    expect(mmBought).toBeCloseTo(lt1Sold, 6);
  });

  test('Market clearing at t=2', () => {
    const params = DEFAULT_PARAMS;
    const simulation = runSimulation(params, { deterministicPath: true });

    // Total sold (MMs + LT1) = total bought (LT2)
    const totalSold = params.n * simulation.equilibrium.q1_MM + simulation.equilibrium.q1_LT1;
    const lt2Bought = params.i;

    expect(totalSold).toBeCloseTo(lt2Bought, 6);
  });

  test('All holdings zero after t=2 (except LT2)', () => {
    const params = DEFAULT_PARAMS;
    const simulation = runSimulation(params, { deterministicPath: true });

    expect(simulation.agents.MM[2].inventory).toBe(0);
    expect(simulation.agents.LT1[2].inventory).toBe(0);
    // LT2 holds i units
    expect(simulation.agents.LT2[2].inventory).toBe(params.i);
  });
});

describe('Price autocorrelation', () => {
  test('Autocorrelation is non-positive', () => {
    const params = DEFAULT_PARAMS;
    const { q } = computeAutocorrelation(params);
    expect(q).toBeLessThanOrEqual(0);
  });

  test('Autocorrelation approaches 0 as n increases', () => {
    const small_n = { ...DEFAULT_PARAMS, n: 2 };
    const large_n = { ...DEFAULT_PARAMS, n: 100 };

    const q1 = computeAutocorrelation(small_n).q;
    const q2 = computeAutocorrelation(large_n).q;

    expect(Math.abs(q2)).toBeLessThan(Math.abs(q1));
  });

  test('Autocorrelation t parameter is non-negative', () => {
    const params = DEFAULT_PARAMS;
    const { t } = computeAutocorrelation(params);
    expect(t).toBeGreaterThanOrEqual(0);
  });
});

describe('Endogenous entry', () => {
  test('solveEndogenousN returns null when c = 0', () => {
    const params = { ...DEFAULT_PARAMS, c: 0 };
    const result = solveEndogenousN(params);
    expect(result).toBeNull();
  });

  test('solveEndogenousN returns positive integer when c > 0', () => {
    const params = { ...DEFAULT_PARAMS, c: 0.001 };
    const result = solveEndogenousN(params);
    expect(result).toBeGreaterThanOrEqual(0);
    expect(Number.isInteger(result)).toBe(true);
  });

  test('Higher c leads to fewer MMs', () => {
    const low_c = { ...DEFAULT_PARAMS, c: 0.0001 };
    const high_c = { ...DEFAULT_PARAMS, c: 0.01 };

    const n1 = solveEndogenousN(low_c);
    const n2 = solveEndogenousN(high_c);

    expect(n1).not.toBeNull();
    expect(n2).not.toBeNull();
    expect(n2!).toBeLessThanOrEqual(n1!);
  });
});

describe('Expected excess return', () => {
  test('Total expected return equals liquidity discount', () => {
    const params = DEFAULT_PARAMS;
    const eq = computeEquilibrium(params);
    const ret = computeExpectedExcessReturn(params);

    expect(ret.total).toBeCloseTo(eq.liquidityDiscount, 6);
  });

  test('Per-unit return is a * sigma^2', () => {
    const params = DEFAULT_PARAMS;
    const ret = computeExpectedExcessReturn(params);
    const expected = params.a * Math.pow(params.sigma, 2);

    expect(ret.perUnit).toBeCloseTo(expected, 6);
  });
});

describe('Simulation with deterministic path', () => {
  test('Deterministic mode uses epsilon = 0', () => {
    const params = DEFAULT_PARAMS;
    const simulation = runSimulation(params, { deterministicPath: true });

    expect(simulation.shocks.epsilon2).toBe(0);
    expect(simulation.shocks.epsilon3).toBe(0);
  });

  test('S2 = mu when epsilon2 = 0', () => {
    const params = DEFAULT_PARAMS;
    const simulation = runSimulation(params, { deterministicPath: true });

    expect(simulation.equilibrium.S2).toBe(params.mu);
  });

  test('S3 = mu when both epsilons = 0', () => {
    const params = DEFAULT_PARAMS;
    const simulation = runSimulation(params, { deterministicPath: true });

    expect(simulation.equilibrium.S3).toBe(params.mu);
  });
});

describe('Simulation with fixed epsilons', () => {
  test('Custom epsilon values are used', () => {
    const params = DEFAULT_PARAMS;
    const simulation = runSimulation(params, {
      deterministicPath: true,
      fixedEpsilon2: 1.5,
      fixedEpsilon3: -0.5,
    });

    expect(simulation.shocks.epsilon2).toBe(1.5);
    expect(simulation.shocks.epsilon3).toBe(-0.5);
  });

  test('S2 reflects epsilon2', () => {
    const params = DEFAULT_PARAMS;
    const eps2 = 2.0;
    const simulation = runSimulation(params, {
      deterministicPath: true,
      fixedEpsilon2: eps2,
    });

    expect(simulation.equilibrium.S2).toBe(params.mu + eps2);
  });

  test('S3 reflects both epsilons', () => {
    const params = DEFAULT_PARAMS;
    const eps2 = 1.5;
    const eps3 = -0.5;
    const simulation = runSimulation(params, {
      deterministicPath: true,
      fixedEpsilon2: eps2,
      fixedEpsilon3: eps3,
    });

    expect(simulation.equilibrium.S3).toBe(params.mu + eps2 + eps3);
  });
});

describe('Seeded simulation reproducibility', () => {
  test('Same seed produces same shocks', () => {
    const params = DEFAULT_PARAMS;
    const seed = 'test-seed-123';

    const sim1 = runSimulation(params, { seed });
    const sim2 = runSimulation(params, { seed });

    expect(sim1.shocks.epsilon2).toBe(sim2.shocks.epsilon2);
    expect(sim1.shocks.epsilon3).toBe(sim2.shocks.epsilon3);
  });

  test('Different seeds produce different shocks', () => {
    const params = DEFAULT_PARAMS;

    const sim1 = runSimulation(params, { seed: 'seed-1' });
    const sim2 = runSimulation(params, { seed: 'seed-2' });

    // These should be different (with overwhelming probability)
    expect(sim1.shocks.epsilon2).not.toBe(sim2.shocks.epsilon2);
  });
});

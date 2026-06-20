/**
 * AOP Service — Interface for sdm.solusiummat.co.id API
 * Handles Used Car (EPI) Simulation Flow
 */

const BASE_URL = 'https://sdm.solusiummat.co.id/api';

export interface AOPBranch {
  branch: string;
}

export interface AOPCar {
  id: number;
  name: string;
  type: string;
  cat: string;
  year: string;
  price_list_collateral: number;
  price_list_collateral_str: string;
}

export interface AOPSimulationData {
  success: boolean;
  data: {
    car: string;
    year: string | number;
    tenor: string | number;
    angsuran: number;
    uang_muka: number;
    harga_jual_bfi: number;
    total_harga_beli_paket: number;
    ntf_murni: number;
    [key: string]: any;
  };
}

/**
 * Fetches all available branches from AOP API
 */
export async function fetchBranches(): Promise<string[]> {
  try {
    const response = await fetch(`${BASE_URL}/simulation-epi/branch`, {
      headers: { 'Accept': 'application/json' }
    });
    const result = await response.json();
    if (result.success && Array.isArray(result.branches)) {
      // Filter out branches with "-- x" (inactive)
      return result.branches
        .map((b: AOPBranch) => b.branch)
        .filter((name: string) => !name.includes('-- x'));
    }
    return [];
  } catch (error) {
    console.error('[AOP Service] Error fetching branches:', error);
    return [];
  }
}

/**
 * Fetches all available years from AOP API
 */
export async function fetchYears(): Promise<string[]> {
  try {
    const response = await fetch(`${BASE_URL}/simulation-epi/year`, {
      headers: { 'Accept': 'application/json' }
    });
    const result = await response.json();
    if (result.success && Array.isArray(result.years)) {
      return result.years;
    }
    return [];
  } catch (error) {
    console.error('[AOP Service] Error fetching years:', error);
    return [];
  }
}

/**
 * Fetches cars based on branch and year, with optional query filtering
 */
export async function fetchCars(branch: string, year: string, query?: string): Promise<AOPCar[]> {
  try {
    const url = `${BASE_URL}/simulation-epi/car?branch=${encodeURIComponent(branch)}&year=${encodeURIComponent(year)}`;
    const response = await fetch(url, {
      headers: { 'Accept': 'application/json' }
    });
    const result = await response.json();
    if (result.success && Array.isArray(result.cars)) {
      let cars = result.cars as AOPCar[];
      
      if (query) {
        const keywords = query.toLowerCase().split(/\s+/).filter(k => k.length >= 2);
        if (keywords.length > 0) {
          cars = cars.filter(car => {
            const carName = car.name.toLowerCase();
            return keywords.every(kw => carName.includes(kw));
          });
        }
      }
      
      return cars;
    }
    return [];
  } catch (error) {
    console.error('[AOP Service] Error fetching cars:', error);
    return [];
  }
}

/**
 * Calculates the simulation based on inputs
 */
export async function calculateSimulation(
  branch: string,
  year: string,
  carId: string | number,
  hargaOtr: string | number,
  tenor: string | number
): Promise<AOPSimulationData | null> {
  try {
    const formData = new URLSearchParams();
    formData.append('branch', branch);
    formData.append('year', year);
    formData.append('car', carId.toString());
    formData.append('harga_otr', hargaOtr.toString());
    formData.append('tenor', tenor.toString());

    const response = await fetch(`${BASE_URL}/simulation-epi/calculate`, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: formData.toString()
    });

    const result = await response.json();
    if (result.success) {
      return result as AOPSimulationData;
    }
    return null;
  } catch (error) {
    console.error('[AOP Service] Error calculating simulation:', error);
    return null;
  }
}

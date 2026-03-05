// index.ts
// Ejecutar con:  npx ts-node index.ts
// Si te da problema con ts-node, usa: npx tsx index.ts

import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

/* ===================== MODELOS (POO) ===================== */

type EstadoFamiliar = "Casado" | "Soltero" | "Viudo";

class Persona {
  constructor(
    public readonly nombre: string,
    public readonly fechaNacimiento: Date,
    public readonly estadoFamiliar: EstadoFamiliar,
    public readonly sueldo: number
  ) {}

  getEdad(hoy: Date = new Date()): number {
    return calcularEdad(this.fechaNacimiento, hoy);
  }
}

class ReglaPrestamo {
  constructor(
    public readonly estado: EstadoFamiliar,
    public readonly edadMinimaExclusiva: number, // "mayor de X años"
    public readonly sueldoDesde: number,
    public readonly sueldoHasta: number,
    public readonly prestamo: number
  ) {}

  aplicaA(persona: Persona, hoy: Date = new Date()): boolean {
    const edad = persona.getEdad(hoy);
    return (
      persona.estadoFamiliar === this.estado &&
      edad > this.edadMinimaExclusiva &&
      persona.sueldo >= this.sueldoDesde &&
      persona.sueldo <= this.sueldoHasta
    );
  }
}

class EvaluadorPrestamo {
  constructor(private readonly reglas: ReglaPrestamo[]) {}

  evaluar(persona: Persona, hoy: Date = new Date()): ReglaPrestamo | null {
    const aplicables = this.reglas.filter((r) => r.aplicaA(persona, hoy));
    if (aplicables.length === 0) return null;

    // Más específica: mayor edad mínima, luego mayor sueldoDesde
    aplicables.sort((a, b) => {
      if (b.edadMinimaExclusiva !== a.edadMinimaExclusiva) {
        return b.edadMinimaExclusiva - a.edadMinimaExclusiva;
      }
      return b.sueldoDesde - a.sueldoDesde;
    });

    return aplicables[0];
  }
}

/* ===================== FUNCIONES (RESPONSABILIDAD ÚNICA) ===================== */

function calcularEdad(fechaNacimiento: Date, hoy: Date): number {
  let edad = hoy.getFullYear() - fechaNacimiento.getFullYear();
  const m = hoy.getMonth() - fechaNacimiento.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < fechaNacimiento.getDate())) edad--;
  return edad;
}

function parseFechaNacimiento(input: string): Date {
  const s = input.trim();

  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const d = new Date(`${s}T00:00:00`);
    if (Number.isNaN(d.getTime())) throw new Error("Fecha inválida.");
    return d;
  }

  // DD/MM/YYYY
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(s)) {
    const [dd, mm, yyyy] = s.split("/").map(Number);
    const d = new Date(yyyy, mm - 1, dd);
    if (Number.isNaN(d.getTime())) throw new Error("Fecha inválida.");
    return d;
  }

  throw new Error("Formato de fecha no válido. Usa YYYY-MM-DD o DD/MM/YYYY.");
}

function parseEstadoFamiliar(input: string): EstadoFamiliar {
  const s = input.trim().toLowerCase();
  if (s === "casado") return "Casado";
  if (s === "soltero") return "Soltero";
  if (s === "viudo") return "Viudo";
  throw new Error('Estado familiar inválido. Usa: "Casado", "Soltero" o "Viudo".');
}

function parseSueldo(input: string): number {
  const limpio = input.replace(/\$/g, "").trim();
  const n = Number(limpio);
  if (!Number.isFinite(n) || n < 0) throw new Error("Sueldo inválido.");
  return n;
}

function formatearDinero(n: number): string {
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function crearReglasDeTabla(): ReglaPrestamo[] {
  return [
    new ReglaPrestamo("Casado", 22, 450.0, 600.0, 2000.0),
    new ReglaPrestamo("Casado", 32, 601.0, 1000.0, 3000.0),
    new ReglaPrestamo("Soltero", 22, 400.0, 600.0, 2500.0),
    new ReglaPrestamo("Soltero", 30, 601.0, 1000.0, 3500.0),
    new ReglaPrestamo("Viudo", 35, 600.0, 1500.0, 4000.0),
  ];
}

function construirLineaCliente(persona: Persona, hoy: Date = new Date()): string {
  const edad = persona.getEdad(hoy);
  return `${persona.nombre}, ${persona.estadoFamiliar.toLowerCase()} de ${edad} años con un sueldo de $${formatearDinero(
    persona.sueldo
  )}`;
}

/* ===================== MAIN ===================== */

async function main() {
  const rl = createInterface({ input, output });

  try {
    console.log("=== Evaluación de Préstamo Personal (POO) ===\n");

    const nombre = (await rl.question("Nombre completo: ")).trim();
    if (!nombre) throw new Error("El nombre no puede estar vacío.");

    const fechaInput = await rl.question("Fecha de nacimiento (YYYY-MM-DD o DD/MM/YYYY): ");
    const fechaNacimiento = parseFechaNacimiento(fechaInput);

    const estadoInput = await rl.question('Estado familiar ("Casado", "Soltero", "Viudo"): ');
    const estadoFamiliar = parseEstadoFamiliar(estadoInput);

    const sueldoInput = await rl.question("Sueldo (ej: 500 o $500.00): ");
    const sueldo = parseSueldo(sueldoInput);

    const persona = new Persona(nombre, fechaNacimiento, estadoFamiliar, sueldo);
    const evaluador = new EvaluadorPrestamo(crearReglasDeTabla());

    const regla = evaluador.evaluar(persona);

    console.log("\n--- RESULTADO ---");
    console.log(`• ${construirLineaCliente(persona)}`);

    if (regla) {
      console.log(`• Se le permite otorgar el prestamo de $${formatearDinero(regla.prestamo)}`);
    } else {
      console.log("• No aplica a ningún tramo de evaluación, no se puede otorgar préstamo.");
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.log("\nERROR:", msg);
  } finally {
    rl.close();
  }
}

main();
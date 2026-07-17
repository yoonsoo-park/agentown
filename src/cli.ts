import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { eventsToJsonl, replayJsonl, runFishingDayScenario } from "./simulation.ts";

interface ParsedArguments {
  command: "simulate" | "replay";
  seed: number;
  days: number;
  output: string;
  input?: string;
}

function valueAfter(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
}

function parsePositiveInteger(value: string | undefined, fallback: number, label: string): number {
  if (value === undefined) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${label} must be a positive integer`);
  }
  return parsed;
}

function parseSeed(value: string | undefined): number {
  if (value === undefined) return 20260717;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error("seed must be a non-negative integer");
  }
  return parsed;
}

function parseArguments(argv: string[]): ParsedArguments {
  const command = argv[0];
  if (command !== "simulate" && command !== "replay") {
    throw new Error(
      "usage: node src/cli.ts simulate [--seed N] [--days N] [--output FILE] | replay --input FILE",
    );
  }

  const input = valueAfter(argv, "--input");
  if (command === "replay" && input === undefined) {
    throw new Error("replay requires --input FILE");
  }

  return {
    command,
    seed: parseSeed(valueAfter(argv, "--seed")),
    days: parsePositiveInteger(valueAfter(argv, "--days"), 1, "days"),
    output: valueAfter(argv, "--output") ?? "tmp/agentown-events.jsonl",
    ...(input === undefined ? {} : { input }),
  };
}

function summary(report: ReturnType<typeof runFishingDayScenario>["report"]): string {
  const residents = report.finalWorld.residents
    .map((resident) => {
      const relationships = Object.entries(resident.relationships)
        .map(([target, score]) => `${target}:${score}`)
        .join(", ");
      return `- ${resident.name}: ${resident.location}; relationships [${relationships || "none"}]`;
    })
    .join("\n");

  return [
    `Agentown simulation complete`,
    `seed=${report.seed} days=${report.days} ticks=${report.ticks} events=${report.events}`,
    `modelCalls=${report.modelCalls} estimatedModelCostUsd=${report.estimatedModelCostUsd}`,
    residents,
  ].join("\n");
}

async function main(): Promise<void> {
  const args = parseArguments(process.argv.slice(2));

  if (args.command === "replay") {
    const inputPath = resolve(args.input as string);
    const replayed = replayJsonl(await readFile(inputPath, "utf8"));
    process.stdout.write(`Replay verified: ${inputPath}\n${summary(replayed.report)}\n`);
    return;
  }

  const run = runFishingDayScenario(args.seed, args.days);
  const outputPath = resolve(args.output);
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, eventsToJsonl(run.events), "utf8");
  process.stdout.write(`${summary(run.report)}\neventLog=${outputPath}\n`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Agentown error: ${message}\n`);
  process.exitCode = 1;
});

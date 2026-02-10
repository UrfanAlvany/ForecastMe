import { NextResponse } from "next/server";
import { z } from "zod/v4";

import { buildColumnProfiles } from "@/lib/forecast/column-profiles";
import { deriveAvailableItems, deriveDateRange } from "@/lib/forecast/dataset-meta";
import { mappingSchema, validateMapping } from "@/lib/forecast/mapping";
import { getSession, updateSessionMapping } from "@/lib/workspace/session-store";

const MappingUpdateSchema = z.object({
  sessionId: z.string().min(1),
  mapping: mappingSchema,
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = MappingUpdateSchema.parse(body);

    const session = await getSession(parsed.sessionId);
    if (!session) {
      return NextResponse.json(
        { error: "Session expired or not found. Please re-upload your CSV." },
        { status: 400 },
      );
    }

    const validation = validateMapping(parsed.mapping, session.headers);
    if (!validation.ok) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const updated = await updateSessionMapping(parsed.sessionId, parsed.mapping);
    if (!updated) {
      return NextResponse.json(
        { error: "Failed to persist mapping changes. Please retry." },
        { status: 500 },
      );
    }

    const availableItems = deriveAvailableItems(session.rows, parsed.mapping);
    const dateRange = deriveDateRange(session.rows, parsed.mapping);
    const profiles = buildColumnProfiles(session.headers, session.rows.slice(0, 400));

    return NextResponse.json(
      {
        mapping: parsed.mapping,
        availableItems,
        dateRange,
        profiles,
      },
      { status: 200 },
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: `Validation error: ${error.issues.map((issue) => issue.message).join(", ")}` },
        { status: 400 },
      );
    }

    const message = error instanceof Error ? error.message : "Failed to update mapping.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

# Relation cardinality migration

`preview_relation_transition` is read-only and returns the engine preview, including `plan_hash`, safety, blockers, and disclaimers.

`migrate_relation` stages that preview. It requires the current plan hash and the engine acknowledgement. It never calls publish.

`add_relation` still creates a new edge. If the edge already exists and the cardinality would change storage, it returns an error telling the agent to preview and stage instead.

Agents inspect versioning, preview, report blockers, stage one edge, summarize the draft, and tell the human to publish in Console.

# Email Thread Analysis Prompt

Analyze the following email thread and generate structured insights.

## Email Thread

{{messagesText}}

{{#if existingInsight}}
## Previous Insight (for context, but generate fresh)

{{existingInsightJson}}
{{/if}}

## Instructions

Generate comprehensive insights following the provided schema.

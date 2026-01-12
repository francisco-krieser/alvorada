# Prompt Templates

This directory contains customizable prompt templates for the insights generation system.

## Available Templates

- **`insights-prompt.template.md`**: Main prompt template for generating insights from email threads
- **`retry-prompt.template.md`**: Template used when retrying after an error

## Template Syntax

Templates use a simple variable substitution syntax:

- `{{variableName}}`: Replaces with the value of `variableName`
- `{{#if variableName}}...{{/if}}`: Conditional block that only renders if `variableName` is defined and not empty

## Available Variables

### insights-prompt.template.md

- `{{messagesText}}`: Formatted email messages
- `{{existingInsight}}`: Boolean flag indicating if previous insight exists
- `{{existingInsightJson}}`: JSON representation of previous insight (only available if `existingInsight` is true)

### retry-prompt.template.md

- `{{errorMessage}}`: Error message from the previous attempt
- `{{originalPrompt}}`: The original prompt that was used

## Customization

You can edit these template files directly to customize the prompts. Changes will be reflected immediately (no restart needed in development mode).

### Example: Adding Custom Instructions

Edit `insights-prompt.template.md`:

```markdown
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

**Important**: Focus on identifying actionable items and prioritize urgent matters.
```

## Notes

- Templates are loaded from the source directory (`src/insights/templates/`) in development
- In production, ensure templates are accessible (they may need to be copied to the dist folder or kept in source)
- Template files use Markdown format for better readability, but you can use plain text if preferred

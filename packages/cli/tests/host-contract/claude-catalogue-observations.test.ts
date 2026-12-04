import { expect, it } from 'vitest';

import { observedClaudeCatalogueMarkers } from '../helpers/claude-native-catalogue.js';

const skill = '/fixture/skills/debug';
const current = '11111111-1111-4111-8111-111111111111';
const old = '22222222-2222-4222-8222-222222222222';
const guideIds = new Set(['read']);
const helperIds = new Set(['bash']);

function capture(guide: string) {
  return [
    {
      type: 'user',
      isSynthetic: true,
      message: {
        content: [
          { type: 'text', text: `Base directory for this skill: ${skill}\nWORKFLOW_${current}` },
        ],
      },
    },
    {
      type: 'user',
      message: {
        content: [
          { type: 'tool_result', tool_use_id: 'read', content: guide },
          { type: 'tool_result', tool_use_id: 'bash', content: `HELPER_${current}` },
          { type: 'tool_result', tool_use_id: 'unrelated', content: `GUIDE_${old}` },
        ],
      },
    },
    {
      type: 'assistant',
      message: {
        content: [
          {
            type: 'text',
            text: `Previous WORKFLOW_${old} GUIDE_${old}. Current GUIDE_${current}.`,
          },
        ],
      },
    },
  ];
}

it('observes the loaded skill, guide and helper even when Claude quotes the previous revision', () => {
  expect(
    observedClaudeCatalogueMarkers(capture(`GUIDE_${current}`), skill, guideIds, helperIds),
  ).toEqual({
    workflowMarker: `WORKFLOW_${current}`,
    guideMarker: `GUIDE_${current}`,
    helperMarker: `HELPER_${current}`,
  });
});

it.each(['', `GUIDE_${current} GUIDE_${old}`])(
  'rejects missing or conflicting evidence from the guide itself',
  guide => {
    expect(() =>
      observedClaudeCatalogueMarkers(capture(guide), skill, guideIds, helperIds),
    ).toThrow('PROPAGATION_MARKER_AMBIGUOUS_OR_MISSING:GUIDE');
  },
);

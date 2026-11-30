import {checkTyped} from './study.mjs';

export function checkKnownAnswer(card, reading, selectedMeaning) {
  // Choices must match the entire option, not a partial synonym in a distractor.
  return {...checkTyped(card, reading, ''), meaning: selectedMeaning === card.meaning};
}

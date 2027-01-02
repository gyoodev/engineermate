import { expect, it } from 'vitest';
import { matePlusPrices } from '../src/lib/mate-plus-plans';

it('uses the promotional price for both pass lengths', () => {
  expect(matePlusPrices({ matePlusPrice: 15, matePlusDiscountEnabled: true, matePlusDiscountPrice: 7.99 }))
    .toEqual({ regular: 15, monthly: 7.99, yearly: 95.88 });
});

it.each([0, -1, 15, 16, NaN, '7'])('ignores invalid discounts (%s)', discount => {
  expect(matePlusPrices({ matePlusPrice: 15, matePlusDiscountEnabled: true, matePlusDiscountPrice: discount })?.yearly).toBe(180);
});

it('requires a valid base price and explicit discount activation', () => {
  expect(matePlusPrices(null)).toBeNull();
  expect(matePlusPrices({ matePlusPrice: 0 })).toBeNull();
  expect(matePlusPrices({ matePlusPrice: 15, matePlusDiscountPrice: 7 })?.monthly).toBe(15);
});

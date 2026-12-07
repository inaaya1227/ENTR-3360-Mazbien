-- Rewrite existing Mazbien prices onto the realistic scale.
-- Safe to run more than once. Catalog prices and saved catalog selections are set to
-- the amounts below. Custom extras still on the old scale are divided once.
-- Payments are left as they are.
--
-- Tier ranges are the old amounts divided by 100 (already multiples of $5):
--   Bronze  $12,000–$18,000  →  $120–$180
--   Silver  $28,000–$42,000  →  $280–$420
--   Gold    $54,000–$78,000  →  $540–$780
-- Add-ons divided by 100 land between $25 and $85, under the $100 floor.
-- Dividing by 25 is the closest divisor to 100 that keeps every add-on
-- between $100 and $800, rounded to the nearest $5, in the same order:
--   Change-management office hours       $4,500 → $180
--   Department champion network          $6,000 → $240
--   Train-the-trainer cascade            $8,500 → $340
--   AI governance & allowed-use lab      $7,000 → $280
--   Deflection measurement pack          $3,500 → $140
--   90-day executive impact brief        $2,500 → $100
-- quote_total is rebuilt the same way the app does: tier range plus the
-- selected add-on prices, or "Custom scoped" when the tier has no range.
-- The deposit stays 10% of the tier low end plus selected add-ons,
-- rounded to a whole dollar. That math is in the app, not in this script.

begin;

update public.addons as catalog
set price = prices.price
from (
  values
    ('Change-management office hours', 180.00),
    ('Department champion network', 240.00),
    ('Train-the-trainer cascade', 340.00),
    ('AI governance & allowed-use lab', 280.00),
    ('Deflection measurement pack', 140.00),
    ('90-day executive impact brief', 100.00)
) as prices(name, price)
where catalog.name = prices.name
  and catalog.price is distinct from prices.price;

-- Catalog selections follow the catalog row. A second run finds them already equal.
update public.assessment_addons as selected
set price_at_selection = catalog.price
from public.addons as catalog
where selected.addon_id = catalog.id
  and selected.price_at_selection is distinct from catalog.price;

-- Custom extras have no catalog row. Only amounts still on the old scale
-- ($2,500 up to $100,000) are divided by 100 and rounded to the nearest $5.
-- The result is below $2,500, so a second run does not divide them again.
update public.assessment_addons
set price_at_selection = round(price_at_selection / 100 / 5) * 5
where addon_id is null
  and price_at_selection >= 2500
  and price_at_selection < 100000;

update public.assessments as assessment
set quote_total = rebuilt.label
from (
  select
    a.id,
    case
      when a.tier = 'premium' then
        case
          when coalesce(sum(aa.price_at_selection), 0) > 0 then
            'Custom scoped + $' || trim(to_char(round(sum(aa.price_at_selection))::int, 'FM999,999,999'))
          else 'Custom scoped'
        end
      when a.tier in ('bronze', 'silver', 'gold') then format(
        '$%s – $%s',
        trim(to_char(
          (case a.tier when 'bronze' then 120 when 'silver' then 280 else 540 end)
          + coalesce(sum(aa.price_at_selection), 0),
          'FM999,999,999'
        )),
        trim(to_char(
          (case a.tier when 'bronze' then 180 when 'silver' then 420 else 780 end)
          + coalesce(sum(aa.price_at_selection), 0),
          'FM999,999,999'
        ))
      )
      else a.quote_total
    end as label
  from public.assessments a
  left join public.assessment_addons aa on aa.assessment_id = a.id
  group by a.id
) as rebuilt
where assessment.id = rebuilt.id
  and assessment.quote_total is distinct from rebuilt.label;

commit;

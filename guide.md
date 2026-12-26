# Which query came first?

Two offline agents compare query records after a field trip. The desk machine reports event A at 100 ms and the field machine reports B at 112 ms on a shared nominal scale. Does the desk record come first? Before sorting, ask which clocks stamped the records and whether anyone compared those clocks. This handbook uses invented readings. All intervals include both endpoints.

Два агенти працювали без мережі. Один записав подію A на 100 мс, другий подію B на 112 мс. Перш ніж сортувати, з’ясуйте, хто ставив позначки часу та як звіряли годинники.

## Clock correction · поправка годинника

Take the recorded time and add the correction for that clock. A slow clock needs a positive correction. A fast clock needs a negative one. Compare corrected B minus corrected A. A negative gap puts B first. A positive gap puts A first. A common correction cancels from the difference.

Use one constant correction per clock only over a period where that assumption is justified. Split the clock into separate identifiers at a reset or step. Include all relevant uncertainty, including resolution, in the model. If a fixed correction cannot describe it, withhold the conclusion.

До позначки повільного годинника додаємо додатну поправку. Від виправленого часу B віднімаємо виправлений час A. Від’ємний результат означає, що B була першою. Після переведення годинника потрібен окремий ідентифікатор.

## Relay bounds · проміжна станція

A link from X to Y bounds the correction of Y minus that of X. Reverse the link by negating both endpoints and swapping them. Add bounds along one route. Every route constrains the same difference. Intersect them, keeping the greatest lower and least upper bound.

Suppose desk to hub gives [5, 8] and hub to field gives [−27, −22]. Together they imply [−22, −14]. A direct reading of [−24, 15] allows both orders on its own. The tighter route plus the raw gap of 12 gives [−10, −2]. B comes first. Dropping either relay link loses that conclusion.

Уздовж шляху межі додаються. Для різних шляхів беремо перетин. Прямий вимір надто широкий, проте через станцію виходить від −10 до −2 мс. Отже, B випереджає A принаймні на 2 мс.

## Two timelines · обидва порядки

Change just the hub to field upper bound to −18. The corrected gap now runs from −10 to 2. Give two complete explanations. In desk, hub, field order, corrections [0, 5, −22] put B first. Corrections [0, 8, −10] put A first. Check every observation in both explanations.

For a raw gap of 12 the deciding correction difference is −12. Ask whether field minus desk is strictly below or strictly above that threshold. A midpoint or majority vote cannot settle the order. Do not average measurements that express guaranteed bounds.

Якщо межі охоплюють і додатні, і від’ємні значення, покажіть два узгоджені набори поправок. Запитайте, по який бік від −12 мс лежить різниця поправок. Середнє значення не дає відповіді.

## Zero boundary · одна позначка

With a hub to field upper bound of −20, the corrected gap spans [−10, 0]. B may precede A or share its tick. Say “B is no later than A” and keep the possibility of equality. The statement “B came first” goes too far.

Even a singleton [0, 0] establishes only equal modeled ticks. Coarse timestamps can conceal a sequence within that tick. A screen can sort equal entries by a stable display key if it makes clear that the tie remains.

Коли можливий нуль, строга нерівність потребує додаткових даних. Для меж від −10 до 0 скажіть «B відбулася не пізніше за A». Однакові мілісекундні позначки не встановлюють фізичної одночасності.

## Impossible loop · суперечливі виміри

Read each upper bound as a limit on one step. A closed walk returns to the same clock, so the steps must sum to zero in any real assignment. If even their upper limits add to a negative number, no assignment satisfies the observations.

A route through the hub caps field minus desk at −14. A direct lower bound of −13 caps the reverse step at 13. The loop gives 8 − 22 + 13 = −1. Report the three rows and check units, direction and clock resets. Removing a row for diagnosis never establishes which instrument erred.

Замкнений шлях має нульову суму поправок. Якщо сума навіть верхніх меж від’ємна, виміри несумісні. Перевірте одиниці, напрям і зміни часу. Не призначайте винного за одним циклом.

## Missing bridge · бракує зв’язку

If the field clock is isolated, all clocks in its group can slide together by any distance. Every internal comparison remains true. Even a difference of several days between the records would leave either order possible under these assumptions.

Request one bounded comparison joining the two groups, valid for the observation period. It makes the range finite. Whether it resolves the order depends on its precision. Keep a missing link distinct from a measured difference of zero.

Усю відокремлену групу можна зсунути на довільний час. Потрібен хоча б один вимір між групами. Він дасть скінченні межі, хоча порядку подій може не визначити.

## Receipt scope · межі квитанції

Verify each bundle with its own image before citing retrieval. Then treat the recorded creation time as an observation. Record the origin of the calibration separately. The two names a reviewer assigns to clocks are modeling choices. Different records can share a clock and one device can change its time base.

Order here refers only to the modeled creation ticks. A search may have started earlier. A result may have reached a person later. To claim that one agent relied on another, seek a documented handoff such as a reference to the earlier output in the next input.

Квитанція дає змогу перевірити пошук. Для звірки часу потрібні окремі дані. Навіть якщо черговість створення записів відома, залежність другого запиту від першого потребує свідчення передавання результату.

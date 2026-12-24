"""Shared helpers and the cards that every spacecraft has (wheels, computer, star trackers)."""


def C(cid, nodes, name, desc):
    return dict(id=cid, nodes=nodes, name=name, desc=desc)


def wheels(where, tr, en, ru):
    return C('Reaction_Wheels', {'Reaction_Wheel_Assembly*': where},
      ('Tepki tekerlekleri', 'Reaction wheels', 'Маховики'),
      ("Bu ağır tekerlekler hızlanınca teleskop ters yöne döner, yavaşlayınca durur. Böylece yakıt harcamadan istenen yöne bakılır. " + tr,
       "When these heavy wheels speed up, the telescope turns the other way; when they slow down, it stops. That is how it points without using fuel. " + en,
       "Когда эти тяжёлые колёса разгоняются, телескоп поворачивается в другую сторону, а когда тормозят — останавливается. Так он наводится на цель без расхода топлива. " + ru))


def computer(where, tr, en, ru):
    return C('Computer_and_Power', {'On_Board_Flight_Computer_OBC': where, 'Power_Control_and_Distribution_Unit_PCDU': where, 'Lithium_Ion_Battery_Pack': where},
      ('Bilgisayar, güç ve batarya', 'Computer, power and battery', 'Компьютер, питание и батарея'),
      ("Uçuş bilgisayarı komutları yürütür ve bütün sistemleri izler. Güç ünitesi elektriği cihazlara dağıtır, batarya ise panellerin yetmediği anlarda devreye girer. " + tr,
       "The flight computer carries out commands and watches over every system. The power unit shares out electricity, and the battery steps in whenever the solar panels are not enough. " + en,
       "Бортовой компьютер выполняет команды и следит за всеми системами. Блок питания распределяет электричество, а батарея помогает, когда солнечных панелей не хватает. " + ru))


def trackers(where, tr, en, ru):
    return C('Star_Trackers', {'Star_Tracker_Optical_Head*': where},
      ('Yıldız izleyiciler', 'Star trackers', 'Звёздные датчики'),
      ("Bu küçük kameralar yıldızların fotoğrafını çekip bir yıldız haritasıyla karşılaştırır. Teleskop böylece uzayda tam olarak nereye baktığını bilir. " + tr,
       "These small cameras photograph the stars and compare them with a star map. That tells the telescope exactly where it is pointing. " + en,
       "Эти небольшие камеры снимают звёзды и сравнивают их со звёздной картой. Так телескоп точно знает, куда он смотрит. " + ru))

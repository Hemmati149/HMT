# تولید data/symbols-registry.json: ۵۷ رکورد نام‌دار موجود + فهرست پایه‌ی نمادها.
# همه‌ی ردیف‌های افزوده verified=false هستند تا با TSETMC/CoinGecko تطبیق زنده شوند. هیچ نام ساختگی «X-41» ساخته نمی‌شود.
import json,datetime
pub=json.load(open('data/symbols-public.json',encoding='utf8'))['items']
R=[];seen=set()
def add(sym,market,industry,name=None,src="base",verified=False):
    market={"بورس کالا":"کالا و انرژی","انرژی":"کالا و انرژی","بورس انرژی":"کالا و انرژی"}.get(market,market)
    k=(market,sym)
    if k in seen:return
    seen.add(k);R.append({"sym":sym,"name":name,"market":market,"industry":industry,"src":src,"verified":verified})
for it in pub: add(it['sym'],it['market'],it.get('industry') or '—',it.get('name'),"public-list",False)
B={"فلزات اساسی":"فولاد فملی کگل کچاد ومعادن فخوز فجر ذوب فایرا فسبزوار فاسمین کروی فروس فمراد فصبا کاوه",
"پتروشیمی و شیمیایی":"شپنا شبندر شتران شبریز شاراک شخارک شفن شپلی شاوان شکلر شسپا شپاکسا فارس",
"بانک و مؤسسه اعتباری":"وبملت وتجارت وبصادر وپاسار وسینا وپارس وکار وخاور",
"سرمایه‌گذاری و هلدینگ":"شستا وغدیر وبوعلی وسپه وآذر ومدیر",
"خودرو و قطعات":"خودرو خساپا خگستر خمحرکه خزامیا خبهمن خپارس خاور خریخت",
"دارویی":"دسبحان دانا دفارا ددام دکوثر دتماد دزهراوی دالبر دعبید دشیمی دلقما دسینا دکیمی",
"سیمان و ساختمان":"سشرق سخزر سفارس سکرما سدشت سبهان سمازن سهگمت سصفها سغرب سقزوی سفا ثنام ثملی",
"غذایی و کشاورزی":"غشهداب غگل غمینو غشان غپینو غدشت غزر غسالم غبشهر غنوش",
"مخابرات و خدمات":"اخابر حتوکا حپترو حسیر",
"فنی مهندسی":"تاپیکو"}
F={"فلزات و معدن":"کگهر آریا مارون هجرت فهامون","پتروشیمی و شیمیایی":"زاگرس نوری شبصیر","بانک و مالی":"بپاس آران ارفع آریان وگردش","انرژی و برق":"ومپنا کاسپن","غذایی و دارویی":"نشکر غدانه حسینا دقاض","فنی مهندسی و صنعت":"نیروترانسفو درپاد رانز فزر","بازار و بورس‌ها":"همراه فرابورس انرژی بورس کالا"}
for ind,s in B.items():
    for x in s.split(): add(x,"بورس",ind)
for ind,s in F.items():
    for x in s.split(): add(x,"فرابورس",ind)
C="BTC:Bitcoin ETH:Ethereum USDT:Tether BNB:BNB SOL:Solana XRP:XRP USDC:USD-Coin DOGE:Dogecoin ADA:Cardano TRX:TRON AVAX:Avalanche SHIB:Shiba-Inu TON:Toncoin LINK:Chainlink DOT:Polkadot BCH:Bitcoin-Cash NEAR:NEAR POL:Polygon LTC:Litecoin UNI:Uniswap ICP:Internet-Computer APT:Aptos ETC:Ethereum-Classic XLM:Stellar FIL:Filecoin ATOM:Cosmos HBAR:Hedera ARB:Arbitrum OP:Optimism VET:VeChain INJ:Injective MKR:Maker AAVE:Aave RNDR:Render GRT:The-Graph STX:Stacks IMX:Immutable LDO:Lido SUI:Sui SEI:Sei TIA:Celestia FET:Fetch.ai ALGO:Algorand FLOW:Flow SAND:The-Sandbox MANA:Decentraland AXS:Axie THETA:Theta EGLD:MultiversX XTZ:Tezos EOS:EOS KAS:Kaspa PEPE:Pepe WIF:dogwifhat BONK:Bonk FLOKI:Floki JUP:Jupiter PYTH:Pyth ONDO:Ondo ENA:Ethena CRV:Curve SNX:Synthetix COMP:Compound RUNE:THORChain KAVA:Kava ZEC:Zcash DASH:Dash XMR:Monero NEO:NEO IOTA:IOTA ZIL:Zilliqa ENJ:Enjin CHZ:Chiliz GALA:Gala BAT:Basic-Attention 1INCH:1inch LRC:Loopring ANKR:Ankr QNT:Quant AR:Arweave WLD:Worldcoin TAO:Bittensor XDC:XDC CFX:Conflux MINA:Mina ROSE:Oasis WOO:WOO GMX:GMX DYDX:dYdX BLUR:Blur CAKE:PancakeSwap SUSHI:SushiSwap YFI:yearn BAL:Balancer JASMY:JasmyCoin".split()
for p in C:
    s,n=p.split(':');add(s,"رمزارزها","رمزارز",n.replace('-',' '))
K=[("BRENT","نفت برنت","انرژی"),("WTI","نفت WTI","انرژی"),("NG","گاز طبیعی","انرژی"),("XAU","طلای جهانی (انس)","فلزات گران‌بها"),("XAG","نقره جهانی","فلزات گران‌بها"),("XPT","پلاتین","فلزات گران‌بها"),("XPD","پالادیوم","فلزات گران‌بها"),("HG","مس جهانی","فلزات پایه"),("AL","آلومینیوم جهانی","فلزات پایه"),("ZN","روی جهانی","فلزات پایه"),("NI","نیکل","فلزات پایه"),("PB","سرب","فلزات پایه"),("SN","قلع","فلزات پایه"),("IRONORE","سنگ آهن","مواد معدنی"),("COKINGCOAL","زغال‌سنگ کک‌شو","مواد معدنی"),
("WHEAT","گندم","کشاورزی"),("CORN","ذرت","کشاورزی"),("SOY","سویا","کشاورزی"),("SUGAR","شکر","کشاورزی"),("COFFEE","قهوه","کشاورزی"),
("شمش‌فولاد","شمش فولاد (بورس کالا)","بورس کالا"),("ورق‌گرم","ورق گرم فولادی","بورس کالا"),("میلگرد","میلگرد","بورس کالا"),("تیرآهن","تیرآهن","بورس کالا"),("مس‌کاتد","مس کاتد","بورس کالا"),("شمش‌آلومینیوم","شمش آلومینیوم","بورس کالا"),("شمش‌روی","شمش روی","بورس کالا"),("اوره","اوره","بورس کالا"),("متانول","متانول","بورس کالا"),("پلی‌اتیلن","پلی‌اتیلن","بورس کالا"),("پلی‌پروپیلن","پلی‌پروپیلن","بورس کالا"),("قیر","قیر","بورس کالا"),("گوگرد","گوگرد","بورس کالا"),("نفتا","نفتا","بورس کالا"),("LPG","گاز مایع","بورس کالا"),("زعفران","زعفران","بورس کالا"),("سکه‌امامی","سکه امامی","بورس کالا"),("شمش‌طلا","شمش طلا","بورس کالا"),
("برق‌بورس‌انرژی","برق (بورس انرژی)","بورس انرژی"),("نفت‌خام‌بورس‌انرژی","نفت خام (بورس انرژی)","بورس انرژی"),("گازوئیل","گازوئیل","بورس انرژی"),("بنزین","بنزین","بورس انرژی"),("نفت‌کوره","نفت کوره","بورس انرژی")]
for s,n,i in K: add(s,"کالا و انرژی",i,n)
out={"updated":datetime.date.today().isoformat(),"note":"فهرست پایه؛ verified=false یعنی هنوز با منبع زنده (TSETMC/CoinGecko) تطبیق نشده. هدف رسمی: بورس ۵۰۰، فرابورس ۴۰۰، کالا و انرژی ۳۵۰، رمزارز ۲۵۰.","targets":{"بورس":500,"فرابورس":400,"کالا و انرژی":350,"رمزارزها":250},"items":R}
json.dump(out,open('data/symbols-registry.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
from collections import Counter;print(len(R),Counter(r['market'] for r in R))

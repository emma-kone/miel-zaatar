import json,os
b=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../src/constants/')
MOTS={'champignon':'champignon','olive':'olive','poivron':'poivron','oignon':'oignon','maïs':'mais','poivre':'poivre','poulet':'poulet','viande':'viande','jambon de bœuf':'jambon','merguez':'merguez','thon':'thon','crevette':'crevette','saumon':'saumon'}
R={}
for r in json.load(open(b+'carte.json',encoding='utf8')):
    if r['id']=='pizzas':
        for p in r['plats']:
            m=p['detail'].split(', ');R[p['photo']]=dict(sauce='bolognaise' if 'sauce bolognaise' in m else 'tomate' if 'sauce tomate' in m else 'creme',garnitures=[MOTS[x] for x in m if x in MOTS],zaatar='fromage Miel & Zaatar' in m)
json.dump(R,open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'recettes.json'),'w',encoding='utf8'),ensure_ascii=False,indent=1);print(len(R),*R.items(),sep='\n')

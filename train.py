"""
ChronicCare — Dataset Generator + Model Trainer
Diseases: Diabetes, Hypertension, Heart Disease, Asthma,
          Chronic Kidney Disease, Liver Disease, Healthy
"""
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingClassifier, RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.metrics import classification_report, accuracy_score
import joblib, os, json, warnings
warnings.filterwarnings('ignore')

np.random.seed(42)
N = 5000

def clamp(a,lo,hi): return np.clip(a,lo,hi)

FEATURES = ['age','bmi','glucose','blood_pressure','cholesterol','hemoglobin',
            'creatinine','alt','oxygen_saturation','fever','fatigue','weight_loss',
            'frequent_urination','chest_pain','shortness_of_breath','wheezing',
            'nausea','jaundice','swelling','smoking','alcohol','family_history','gender']

def make(disease, n, **kw):
    d = dict(disease=disease)
    d.update(kw)
    return pd.DataFrame(d)

frames = [
    make('Healthy',N,
         age=clamp(np.random.normal(35,10,N),18,60).astype(int),
         bmi=clamp(np.random.normal(22,2,N),18,27).round(2),
         glucose=clamp(np.random.normal(90,8,N),70,110).round(1),
         blood_pressure=clamp(np.random.normal(75,5,N),60,85).round(1),
         cholesterol=clamp(np.random.normal(170,20,N),120,200).round(1),
         hemoglobin=clamp(np.random.normal(14,1,N),12,17).round(2),
         creatinine=clamp(np.random.normal(0.9,0.15,N),0.6,1.2).round(2),
         alt=clamp(np.random.normal(25,5,N),10,40).round(1),
         oxygen_saturation=clamp(np.random.normal(98,.5,N),96,100).round(1),
         fever=np.zeros(N,int), fatigue=(np.random.rand(N)<.05).astype(int),
         weight_loss=np.zeros(N,int), frequent_urination=np.zeros(N,int),
         chest_pain=np.zeros(N,int), shortness_of_breath=np.zeros(N,int),
         wheezing=np.zeros(N,int), nausea=np.zeros(N,int),
         jaundice=np.zeros(N,int), swelling=np.zeros(N,int),
         smoking=(np.random.rand(N)<.1).astype(int),
         alcohol=(np.random.rand(N)<.1).astype(int),
         family_history=(np.random.rand(N)<.1).astype(int),
         gender=np.random.randint(0,2,N)),
    make('Diabetes',N,
         age=clamp(np.random.normal(52,12,N),25,80).astype(int),
         bmi=clamp(np.random.normal(30,4,N),22,45).round(2),
         glucose=clamp(np.random.normal(160,30,N),110,300).round(1),
         blood_pressure=clamp(np.random.normal(82,8,N),65,110).round(1),
         cholesterol=clamp(np.random.normal(215,30,N),150,320).round(1),
         hemoglobin=clamp(np.random.normal(13,1.5,N),9,16).round(2),
         creatinine=clamp(np.random.normal(1.1,.3,N),.7,2.5).round(2),
         alt=clamp(np.random.normal(35,10,N),15,80).round(1),
         oxygen_saturation=clamp(np.random.normal(97,1,N),93,100).round(1),
         fever=(np.random.rand(N)<.1).astype(int),
         fatigue=(np.random.rand(N)<.75).astype(int),
         weight_loss=(np.random.rand(N)<.55).astype(int),
         frequent_urination=(np.random.rand(N)<.85).astype(int),
         chest_pain=(np.random.rand(N)<.1).astype(int),
         shortness_of_breath=(np.random.rand(N)<.15).astype(int),
         wheezing=np.zeros(N,int),
         nausea=(np.random.rand(N)<.3).astype(int),
         jaundice=np.zeros(N,int),
         swelling=(np.random.rand(N)<.2).astype(int),
         smoking=(np.random.rand(N)<.25).astype(int),
         alcohol=(np.random.rand(N)<.15).astype(int),
         family_history=(np.random.rand(N)<.5).astype(int),
         gender=np.random.randint(0,2,N)),
    make('Hypertension',N,
         age=clamp(np.random.normal(55,12,N),30,85).astype(int),
         bmi=clamp(np.random.normal(28,4,N),20,42).round(2),
         glucose=clamp(np.random.normal(105,15,N),75,160).round(1),
         blood_pressure=clamp(np.random.normal(98,10,N),85,130).round(1),
         cholesterol=clamp(np.random.normal(225,35,N),160,330).round(1),
         hemoglobin=clamp(np.random.normal(13.5,1.5,N),10,17).round(2),
         creatinine=clamp(np.random.normal(1.1,.3,N),.7,2.2).round(2),
         alt=clamp(np.random.normal(30,8,N),12,60).round(1),
         oxygen_saturation=clamp(np.random.normal(97,1,N),93,100).round(1),
         fever=(np.random.rand(N)<.05).astype(int),
         fatigue=(np.random.rand(N)<.55).astype(int),
         weight_loss=(np.random.rand(N)<.1).astype(int),
         frequent_urination=(np.random.rand(N)<.2).astype(int),
         chest_pain=(np.random.rand(N)<.35).astype(int),
         shortness_of_breath=(np.random.rand(N)<.3).astype(int),
         wheezing=(np.random.rand(N)<.05).astype(int),
         nausea=(np.random.rand(N)<.2).astype(int),
         jaundice=np.zeros(N,int),
         swelling=(np.random.rand(N)<.25).astype(int),
         smoking=(np.random.rand(N)<.35).astype(int),
         alcohol=(np.random.rand(N)<.3).astype(int),
         family_history=(np.random.rand(N)<.55).astype(int),
         gender=np.random.randint(0,2,N)),
    make('Heart Disease',N,
         age=clamp(np.random.normal(60,10,N),35,85).astype(int),
         bmi=clamp(np.random.normal(27,4,N),18,42).round(2),
         glucose=clamp(np.random.normal(115,20,N),75,200).round(1),
         blood_pressure=clamp(np.random.normal(92,12,N),70,125).round(1),
         cholesterol=clamp(np.random.normal(240,40,N),160,380).round(1),
         hemoglobin=clamp(np.random.normal(12.5,1.5,N),9,16).round(2),
         creatinine=clamp(np.random.normal(1.2,.35,N),.7,2.8).round(2),
         alt=clamp(np.random.normal(32,10,N),12,70).round(1),
         oxygen_saturation=clamp(np.random.normal(95,2,N),88,100).round(1),
         fever=(np.random.rand(N)<.08).astype(int),
         fatigue=(np.random.rand(N)<.8).astype(int),
         weight_loss=(np.random.rand(N)<.2).astype(int),
         frequent_urination=(np.random.rand(N)<.1).astype(int),
         chest_pain=(np.random.rand(N)<.9).astype(int),
         shortness_of_breath=(np.random.rand(N)<.85).astype(int),
         wheezing=(np.random.rand(N)<.1).astype(int),
         nausea=(np.random.rand(N)<.45).astype(int),
         jaundice=np.zeros(N,int),
         swelling=(np.random.rand(N)<.5).astype(int),
         smoking=(np.random.rand(N)<.5).astype(int),
         alcohol=(np.random.rand(N)<.25).astype(int),
         family_history=(np.random.rand(N)<.6).astype(int),
         gender=np.random.choice([0,1],N,p=[.35,.65])),
    make('Asthma',N,
         age=clamp(np.random.normal(32,15,N),5,70).astype(int),
         bmi=clamp(np.random.normal(24,4,N),16,38).round(2),
         glucose=clamp(np.random.normal(92,10,N),70,130).round(1),
         blood_pressure=clamp(np.random.normal(76,6,N),60,92).round(1),
         cholesterol=clamp(np.random.normal(180,25,N),120,250).round(1),
         hemoglobin=clamp(np.random.normal(13.5,1.2,N),10,17).round(2),
         creatinine=clamp(np.random.normal(.9,.2,N),.6,1.5).round(2),
         alt=clamp(np.random.normal(26,7,N),10,55).round(1),
         oxygen_saturation=clamp(np.random.normal(94,2.5,N),85,99).round(1),
         fever=(np.random.rand(N)<.2).astype(int),
         fatigue=(np.random.rand(N)<.6).astype(int),
         weight_loss=(np.random.rand(N)<.05).astype(int),
         frequent_urination=np.zeros(N,int),
         chest_pain=(np.random.rand(N)<.4).astype(int),
         shortness_of_breath=(np.random.rand(N)<.92).astype(int),
         wheezing=(np.random.rand(N)<.95).astype(int),
         nausea=(np.random.rand(N)<.1).astype(int),
         jaundice=np.zeros(N,int),
         swelling=(np.random.rand(N)<.05).astype(int),
         smoking=(np.random.rand(N)<.2).astype(int),
         alcohol=(np.random.rand(N)<.1).astype(int),
         family_history=(np.random.rand(N)<.45).astype(int),
         gender=np.random.randint(0,2,N)),
    make('Chronic Kidney Disease',N,
         age=clamp(np.random.normal(58,12,N),30,85).astype(int),
         bmi=clamp(np.random.normal(26,4,N),17,40).round(2),
         glucose=clamp(np.random.normal(130,30,N),80,280).round(1),
         blood_pressure=clamp(np.random.normal(92,12,N),70,130).round(1),
         cholesterol=clamp(np.random.normal(210,35,N),140,320).round(1),
         hemoglobin=clamp(np.random.normal(10,2,N),6,14).round(2),
         creatinine=clamp(np.random.normal(4.5,2,N),1.5,12).round(2),
         alt=clamp(np.random.normal(28,8,N),10,60).round(1),
         oxygen_saturation=clamp(np.random.normal(96,1.5,N),90,100).round(1),
         fever=(np.random.rand(N)<.15).astype(int),
         fatigue=(np.random.rand(N)<.85).astype(int),
         weight_loss=(np.random.rand(N)<.45).astype(int),
         frequent_urination=(np.random.rand(N)<.6).astype(int),
         chest_pain=(np.random.rand(N)<.2).astype(int),
         shortness_of_breath=(np.random.rand(N)<.4).astype(int),
         wheezing=(np.random.rand(N)<.05).astype(int),
         nausea=(np.random.rand(N)<.65).astype(int),
         jaundice=(np.random.rand(N)<.1).astype(int),
         swelling=(np.random.rand(N)<.8).astype(int),
         smoking=(np.random.rand(N)<.25).astype(int),
         alcohol=(np.random.rand(N)<.15).astype(int),
         family_history=(np.random.rand(N)<.35).astype(int),
         gender=np.random.randint(0,2,N)),
    make('Liver Disease',N,
         age=clamp(np.random.normal(48,12,N),20,75).astype(int),
         bmi=clamp(np.random.normal(26,5,N),17,42).round(2),
         glucose=clamp(np.random.normal(108,20,N),70,200).round(1),
         blood_pressure=clamp(np.random.normal(80,8,N),60,105).round(1),
         cholesterol=clamp(np.random.normal(195,30,N),120,300).round(1),
         hemoglobin=clamp(np.random.normal(11.5,2,N),7,16).round(2),
         creatinine=clamp(np.random.normal(1.1,.4,N),.5,3).round(2),
         alt=clamp(np.random.normal(95,50,N),40,400).round(1),
         oxygen_saturation=clamp(np.random.normal(96,1.5,N),90,100).round(1),
         fever=(np.random.rand(N)<.3).astype(int),
         fatigue=(np.random.rand(N)<.82).astype(int),
         weight_loss=(np.random.rand(N)<.55).astype(int),
         frequent_urination=(np.random.rand(N)<.1).astype(int),
         chest_pain=(np.random.rand(N)<.08).astype(int),
         shortness_of_breath=(np.random.rand(N)<.2).astype(int),
         wheezing=np.zeros(N,int),
         nausea=(np.random.rand(N)<.75).astype(int),
         jaundice=(np.random.rand(N)<.8).astype(int),
         swelling=(np.random.rand(N)<.55).astype(int),
         smoking=(np.random.rand(N)<.2).astype(int),
         alcohol=(np.random.rand(N)<.65).astype(int),
         family_history=(np.random.rand(N)<.3).astype(int),
         gender=np.random.choice([0,1],N,p=[.4,.6])),
]

print("="*55)
print("  ChronicCare — ML Training Pipeline")
print("="*55)

print("\n[1/4] Generating dataset...")
df = pd.concat(frames, ignore_index=True).sample(frac=1,random_state=42).reset_index(drop=True)
os.makedirs('data',exist_ok=True)
df.to_csv('data/chronic_disease_dataset.csv',index=False)
print(f"   {len(df):,} rows | 7 classes")

print("\n[2/4] Encoding...")
X = df[FEATURES].values
le = LabelEncoder()
y  = le.fit_transform(df['disease'])
X_train,X_test,y_train,y_test = train_test_split(X,y,test_size=.2,random_state=42,stratify=y)
scaler = StandardScaler()
Xtr,Xte = scaler.fit_transform(X_train), scaler.transform(X_test)

print("\n[3/4] Training...")
rf = RandomForestClassifier(n_estimators=200,max_depth=20,random_state=42,n_jobs=-1)
rf.fit(X_train,y_train)
rf_acc = accuracy_score(y_test,rf.predict(X_test))
print(f"   RandomForest     : {rf_acc:.4f}")

gb = GradientBoostingClassifier(n_estimators=150,max_depth=6,learning_rate=.1,random_state=42)
gb.fit(Xtr,y_train)
gb_acc = accuracy_score(y_test,gb.predict(Xte))
print(f"   GradientBoosting : {gb_acc:.4f}")

best,sc = (gb,True) if gb_acc>rf_acc else (rf,False)
name    = 'GradientBoosting' if gb_acc>rf_acc else 'RandomForest'
acc     = max(rf_acc,gb_acc)
print(f"\n   ✓ Best: {name} ({acc:.4f})")
print(classification_report(y_test,best.predict(Xte if sc else X_test),target_names=le.classes_))

print("[4/4] Saving...")
os.makedirs('models',exist_ok=True)
joblib.dump(best,  'models/disease_model.pkl')
joblib.dump(scaler,'models/scaler.pkl')
joblib.dump(le,    'models/label_encoder.pkl')
json.dump({'features':FEATURES,'classes':list(le.classes_),'model':name,'accuracy':round(acc,4),'scaled':sc},
          open('models/model_meta.json','w'),indent=2)
print("✓ Complete!\n")

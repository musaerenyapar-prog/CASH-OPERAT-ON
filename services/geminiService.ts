import { GoogleGenAI, Type } from "@google/genai";
import { Employee, ShiftType, Assignment } from "../types";

// Helper to shuffle array
const shuffleArray = <T,>(array: T[]): T[] => {
  const newArray = [...array];
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]];
  }
  return newArray;
};

export const generateSmartSchedule = async (
  employees: Employee[],
  startDateStr: string, // YYYY-MM-DD
  daysToGenerate: number
): Promise<Assignment[]> => {
  
  if (!process.env.API_KEY) {
    console.error("API Key is missing");
    throw new Error("API Key is required to generate schedule.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Listeyi karıştırıyoruz ki AI her seferinde listenin başındakileri seçmesin.
  // Bu, akşam vardiyası rotasyonunun her hafta farklı kişilerle olmasını sağlar.
  const shuffledEmployees = shuffleArray(employees);

  const prompt = `
    Sen uzman bir vardiya planlayıcısısın. Aşağıdaki çalışanlar için ${daysToGenerate} günlük bir plan oluştur.
    
    Başlangıç Tarihi: ${startDateStr}

    Çalışan Listesi (Rolleriyle birlikte):
    ${JSON.stringify(shuffledEmployees.map(e => ({ id: e.id, name: e.name, role: e.role })))}

    Vardiya Tipleri ve Kodları:
    - OFF: İzin günü
    - SHIFT_09_17: 09:00 - 17:00 (Standart Vardiya)
    - SHIFT_09_21: 09:00 - 21:00 (Uzun Vardiya)
    - SHIFT_14_22: 14:00 - 22:00 (Akşam Vardiyası)

    AŞAĞIDAKİ KURALLARA KESİNLİKLE VE TAVİZ VERMEDEN UYMALISIN:

    --- 1. EN KRİTİK KURAL: UZUN VARDİYA ARDIŞIKLIK YASAĞI ---
    *   **KURAL:** Bir çalışana "SHIFT_09_21" atandığı günün ertesinde ASLA tekrar "SHIFT_09_21" ATANAMAZ.
    *   **UYGULAMA:** Eğer Pazartesi "SHIFT_09_21" ise, Salı günü "SHIFT_09_21" OLAMAZ. Planı buna göre dağıt.
    *   **CEZA:** Bu kural ihlal edilirse plan geçersiz sayılır.

    --- 2. AKŞAM VARDİYASI (SHIFT_14_22) ROTASYONU (4 KİŞİLİK EKİP) ---
    *   **ÖNEMLİ:** Lütfen her hafta farklı kişiler seçmeye özen göster.
    *   **HAVUZ:** "Cashier" rolündeki personellerden rastgele 4 kişilik bir "Akşam Ekibi" belirle. (3 tanesi "Asil", 1 tanesi "Joker" olacak).
    *   **DAĞITIM:** Her gün bu 4 kişilik ekipten TAM 3 KİŞİ "SHIFT_14_22" vardiyasında olmalıdır.
    *   **JOKER MANTIĞI:** 
        - 3 Asil personelin izin günleri birbirinden farklı olmalıdır.
        - "Joker" olan 4. kişi, haftada **SADECE 3 GÜN** "SHIFT_14_22" yazılacaktır. Bu 3 gün, Asil akşamcıların izinli (OFF) olduğu günlerdir.
        - Joker personel, akşamcı olmadığı diğer iş günlerinde "SHIFT_09_17" yazılabilir.

    --- 3. GÜNLÜK VARDİYA SAYILARI VE LOKASYON UYUMU ---
    Her gün için aşağıdaki sayılara ulaşılmalıdır:
    *   **SHIFT_14_22 (Akşam):** Her gün NET 3 adet "Cashier".
    *   **SHIFT_09_21 (Uzun):** Her gün NET 5 adet "Cashier". (Lokasyon sayısı 5'e düştü). Şefler/Yöneticiler buraya YAZILAMAZ.
    *   **SHIFT_09_17 (ŞEFLER İÇİN ÖZEL):** Her gün **EN AZ 2 ADET** "Cashier Shift Leader" bu vardiyada çalışmalıdır (Onlara özel lokasyon var).
    *   **SHIFT_09_17 (Standart):** Geriye kalan tüm uygun personeller.

    --- 4. İZİN GÜNÜ DAĞILIMI VE MATEMATİKSEL DENGE (CASHIER ÖZEL) ---
    *   **HEDEF:** "Cashier" rolündeki personellerin izinlerini haftanın günlerine homojen dağıt.
    *   **KURAL:** Her gün **MİNİMUM 2, MAKSİMUM 4** adet "Cashier" izinli (OFF) olabilir.
    *   **YÖNTEM:** Toplam Cashier sayısını güne bölerek operasyonel aksamayı önle.

    --- 5. DİĞER KISITLAMALAR ---
    *   **Yöneticiler:** (Asst. Manager, Supervisor, Shift Leader) SADECE "SHIFT_09_17" veya "OFF" olabilir. (Shift Leaderlar için yukarıdaki minimum 2 kuralına uyarak).
    *   **İzin (OFF):** Herkes haftada tam 1 gün izin yapmalı. İzin günleri ardışık olamaz.
    *   **Haftalık Limit:** Bir personel haftada EN FAZLA 4 kez "SHIFT_09_21" alabilir.

    Lütfen sadece aşağıdaki JSON şemasına uygun veri döndür.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              employeeId: { type: Type.STRING },
              date: { type: Type.STRING, description: "Format YYYY-MM-DD" },
              shiftType: { type: Type.STRING, enum: ["OFF", "SHIFT_09_17", "SHIFT_09_21", "SHIFT_14_22"] }
            },
            required: ["employeeId", "date", "shiftType"]
          }
        }
      }
    });

    let text = response.text;
    if (!text) return [];
    
    // Remove markdown code blocks if present (e.g. ```json ... ```)
    text = text.replace(/```json/g, '').replace(/```/g, '').trim();

    const rawAssignments = JSON.parse(text);
    return rawAssignments.map((a: any) => ({
      employeeId: a.employeeId,
      date: a.date,
      shiftType: a.shiftType as ShiftType,
      locationId: undefined
    }));

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};
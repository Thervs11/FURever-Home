import { useRef, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { router } from "expo-router";
import {
  Button,
  Page,
  colors,
  fontFamilies,
} from "../components/ui";

const slides = [
  {
    image: require("../../assets/Component assets/onboarding_image1_cropped.png"),
    imageLabel: "A person embracing a dog",
    title: "Find your FURever Home",
    description:
      "Adopt a pet or rehome one, with loving families near you in Cavite.",
  },
  {
    image: require("../../assets/Component assets/onboarding_image3_cropped.png"),
    imageLabel: "Map showing nearby pets",
    title: "Browse pets near you",
    description:
      "Explore pets and learn about the people helping them find a home.",
  },
  {
    image: require("../../assets/Component assets/onboarding_image2.png"),
    imageLabel: "People caring for pets",
    title: "Chat and meet owners",
    description:
      "Ask questions, arrange a safe meetup, and take each step with care.",
  },
];

export default function OnboardingScreen() {
  const { width, height } = useWindowDimensions();
  const scrollRef = useRef(null);
  const [step, setStep] = useState(0);
  const isLast = step === slides.length - 1;

  function goToNext() {
    if (isLast) {
      router.push("/terms");
      return;
    }
    scrollRef.current?.scrollTo({ x: width * (step + 1), animated: true });
    setStep(step + 1);
  }

  function updateStep(event) {
    setStep(
      Math.max(
        0,
        Math.min(
          Math.round(event.nativeEvent.contentOffset.x / width),
          slides.length - 1,
        ),
      ),
    );
  }

  return (
    <Page
      scroll={false}
      contentStyle={{
        flex: 1,
        justifyContent: "space-between",
        paddingBottom: 16,
        paddingTop: 8,
      }}
    >
      <View style={{ alignItems: "flex-end" }}>
        <Button
          label="Skip"
          variant="text"
          onPress={() => router.replace("/terms")}
          style={{ minHeight: 44 }}
        />
      </View>

      <ScrollView
        horizontal
        pagingEnabled
        ref={scrollRef}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={updateStep}
        style={{ flex: 1, marginHorizontal: -24 }}
      >
        {slides.map((slide, index) => (
          <View
            key={slide.title}
            style={{
              alignItems: "center",
              justifyContent: "center",
              paddingHorizontal: 24,
              transform: [{ translateY: -50 }],
              width,
            }}
          >
            <View
              accessibilityLabel="FURever Home logo"
              accessible
              style={{
                alignItems: "center",
                flexDirection: "row",
                justifyContent: "center",
                marginBottom: 16,
                transform: [{ translateY: -40 }],
              }}
            >
              <Image
                accessibilityIgnoresInvertColors
                source={require("../../assets/Component assets/logo.png")}
                resizeMode="contain"
                style={{ height: 75, width: 75 }}
              />
              <Image
                accessibilityIgnoresInvertColors
                source={require("../../assets/Component assets/logo text.png")}
                resizeMode="contain"
                style={{ height: 58, width: 110 }}
              />
            </View>
            <Image
              accessibilityLabel={slide.imageLabel}
              accessibilityIgnoresInvertColors
              resizeMode="contain"
              source={slide.image}
              style={{
                borderRadius: 5,
                height: Math.min(height * 0.32, 250),
                marginBottom: 4,
                marginTop: 4,
                maxWidth: 380,
                transform: [{ translateY: -40 }],
                width: "100%",
              }}
            />
            <Text
              style={{
                color: "#FAA464",
                fontFamily: fontFamilies.semibold,
                fontSize: 25,
                lineHeight: 33,
                marginTop: 8,
                textAlign: "center",
              }}
            >
              {slide.title}
            </Text>
            <Text
              style={{
                color: colors.muted,
                fontFamily: fontFamilies.regular,
                fontSize: 14,
                lineHeight: 22,
                marginTop: 8,
                maxWidth: 340,
                textAlign: "center",
              }}
            >
              {slide.description}
            </Text>
          </View>
        ))}
      </ScrollView>

      <View
        style={{
          alignItems: "center",
          gap: 12,
          transform: [{ translateY: -height * 0.2 }],
        }}
      >
        <Text
          accessibilityLabel={`Slide ${step + 1} of ${slides.length}`}
          style={{
            color: colors.deep,
            fontFamily: fontFamilies.semibold,
            fontSize: 14,
            transform: [{ scale: 1.5 }],
          }}
        >
          {slides.map((_, index) => (index === step ? "● " : "○ ")).join("")}
        </Text>
        <View
          style={{
            alignItems: "center",
            alignSelf: "center",
            position: "relative",
            transform: [{ translateY: 92 }],
            width: 174,
          }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isLast ? "Get started" : "Next onboarding screen"}
            onPress={goToNext}
            style={{
              alignItems: "center",
              backgroundColor: "#FAA464",
              borderColor: "#FAA464",
              borderRadius: 28,
              borderWidth: 1,
              elevation: 4,
              justifyContent: "center",
              minHeight: 56,
              shadowColor: "#000",
              shadowOffset: { height: 3, width: 0 },
              shadowOpacity: 0.25,
              shadowRadius: 3,
              transform: [{ scale: 0.95 }],
              width: "100%",
              zIndex: 1,
            }}
          >
            <Text
              style={{
                color: colors.white,
                fontFamily: fontFamilies.semibold,
                fontSize: 23.75,
                lineHeight: 28.5,
              }}
            >
              {isLast ? "Get Started" : "Next"}
            </Text>
          </Pressable>
          <Image
            accessibilityIgnoresInvertColors
            pointerEvents="none"
            resizeMode="contain"
            source={require("../../assets/Component assets/dogOverlay.png")}
            style={{
              elevation: 8,
              height: 56,
              left: 32,
              position: "absolute",
              top: -41,
              width: 110,
              zIndex: 3,
            }}
          />
        </View>
      </View>
    </Page>
  );
}

package com.gglearn.backend.service;

import java.util.List;

/**
 * The GG Learn (system-made) quizzes: one per science topic, written for primary school.
 * Seeded into Firestore by SystemQuizSeeder with these fixed ids; nobody can edit them.
 */
public final class SystemQuizzes {

	public static final String ID_PREFIX = "system-";

	public record Item(String text, List<String> choices, String answer) {
	}

	public record SystemQuiz(String id, String topic, String title, long passingScore, List<Item> questions) {
	}

	private SystemQuizzes() {
	}

	public static String idFor(String topic) {
		return ID_PREFIX + topic;
	}

	/** Question ids are `{quizId}-q{n}`, numbered from 1, so seeding can tell which exist. */
	public static String questionId(String quizId, int n) {
		return quizId + "-q" + n;
	}

	public static List<SystemQuiz> all() {
		return List.of(
				new SystemQuiz(idFor("life"), "life", "Life Science check", 3, List.of(
						new Item("What do plants need to make their own food?", List.of("Sunlight", "Sand", "Plastic"), "Sunlight"),
						new Item("Which animal is a mammal?", List.of("Frog", "Dog", "Shark"), "Dog"),
						new Item("Which part of a plant takes in water from the soil?", List.of("Petals", "Seeds", "Roots"), "Roots"),
						new Item("A caterpillar grows up to become a…", List.of("Butterfly", "Spider", "Beetle"), "Butterfly"),
						new Item("Which of these is a living thing?", List.of("Rock", "Tree", "Water"), "Tree"))),
				new SystemQuiz(idFor("earth"), "earth", "Earth Science check", 3, List.of(
						new Item("What is the closest star to Earth?", List.of("The Moon", "The Sun", "Mars"), "The Sun"),
						new Item("Rain, snow and hail are all kinds of…", List.of("Precipitation", "Erosion", "Magma"), "Precipitation"),
						new Item("What causes day and night?", List.of("Clouds moving", "Earth spinning", "The Moon"), "Earth spinning"),
						new Item("Hot melted rock under the ground is called…", List.of("Ice", "Sand", "Magma"), "Magma"),
						new Item("Which layer of Earth do we live on?", List.of("Crust", "Core", "Mantle"), "Crust"))),
				new SystemQuiz(idFor("physical"), "physical", "Physical Science check", 3, List.of(
						new Item("What force pulls things down toward the ground?", List.of("Magnetism", "Gravity", "Friction"), "Gravity"),
						new Item("Water turns into ice when it…", List.of("Freezes", "Melts", "Boils"), "Freezes"),
						new Item("Which of these does a magnet pull?", List.of("Wooden spoon", "Paper cup", "Iron nail"), "Iron nail"),
						new Item("What do we call a push or a pull?", List.of("Light", "Force", "Sound"), "Force"),
						new Item("Sound is made when things…", List.of("Vibrate", "Freeze", "Shine"), "Vibrate"))));
	}
}
